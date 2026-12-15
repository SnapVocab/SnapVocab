/* eslint-disable max-lines-per-function */
import type { QuizPlayDTO } from '../types';
import * as React from 'react';
import { useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, Text, useSurface } from '@/components/ui';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  EditIcon,
  VolumeIcon,
  XCircleIcon,
} from '@/components/ui/icons';
import { useTts } from '@/lib/hooks/use-tts';
import { translate } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useCheckQuestion } from '../api/quiz-api';
import { useExpiredSessionHandler } from '../hooks/use-expired-session-handler';
import { useFinishQuiz } from '../hooks/use-finish-quiz';
import { classifyQuizError, firstUnresolvedIndex } from '../utils';
import { generateIdempotencyKey } from '../utils/idempotency';
import { QuizProgressHeader } from './quiz-progress-header';

export type FillBlankQuizViewProps = {
  quiz: QuizPlayDTO;
  onExit: () => void;
  /** Reload the session from the server when it moved on (graded elsewhere, terminal). */
  onResync: () => void;
};

export function FillBlankQuizView({ quiz, onExit, onResync }: FillBlankQuizViewProps) {
  const surface = useSurface();
  const questions = quiz.questions || [];

  // Resume at the first question the server has not graded (D18); the Session screen handles "all graded".
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, firstUnresolvedIndex(questions)),
  );
  const [inputText, setInputText] = useState('');
  const [checkState, setCheckState] = useState<'IDLE' | 'CORRECT' | 'INCORRECT'>('IDLE');
  const [correctAnswerText, setCorrectAnswerText] = useState<string>('');
  const { speak, isPlaying: isSpeaking } = useTts();
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  // UNCONFIRMED: the check may have been committed, so the answer stays locked until the same
  // request (same key + same text) is confirmed. REJECTED: nothing was written, edit and resend.
  const [answerNotice, setAnswerNotice] = useState<'UNCONFIRMED' | 'REJECTED' | null>(null);
  const answerLocked = answerNotice === 'UNCONFIRMED';

  const currentQ = questions[currentIndex] || questions[0];
  const meaning = currentQ?.hint?.meaning?.trim();
  const pattern = currentQ?.hint?.pattern?.trim();

  const nextIndex = firstUnresolvedIndex(questions, currentIndex);

  const checkMutation = useCheckQuestion();
  const finishQuiz = useFinishQuiz(quiz.quizId, onResync);
  const handleExpiredSession = useExpiredSessionHandler();

  // Play sentence audio
  const handlePlayAudio = () => {
    if (!currentQ?.prompt) return;
    speak(currentQ.prompt.replace(/_____/g, () => correctAnswerText || 'blank'));
  };

  // Check Answer
  const handleCheck = () => {
    if (!inputText.trim() || checkState !== 'IDLE' || checkMutation.isPending || !currentQ) return;

    checkMutation.mutate(
      {
        questionId: currentQ.questionId,
        data: { answer: inputText.trim() },
        idempotencyKey,
      },
      {
        onSuccess: data => {
          const isCorrect = data.correct;
          setAnswerNotice(null);
          setCheckState(isCorrect ? 'CORRECT' : 'INCORRECT');
          setCorrectAnswerText(data.correctAnswer);

          if (isCorrect && data.correctAnswer)
            speak(currentQ.prompt.replace(/_____/g, () => data.correctAnswer));
        },
        onError: error => {
          if (handleExpiredSession(error)) return;
          const kind = classifyQuizError(error);
          if (kind === 'RESYNC') {
            onResync();
          } else if (kind === 'REJECTED') {
            setIdempotencyKey(generateIdempotencyKey());
            setAnswerNotice('REJECTED');
          } else {
            setAnswerNotice('UNCONFIRMED'); // same key + same locked text on retry
          }
        },
      },
    );
  };

  // Advance to next question or complete
  const handleNext = () => {
    if (nextIndex === -1) {
      finishQuiz.finish();
      return;
    }
    setCurrentIndex(nextIndex);
    setInputText('');
    setCheckState('IDLE');
    setCorrectAnswerText('');
    setIdempotencyKey(generateIdempotencyKey());
  };

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background" edges={['top', 'bottom']}>
      <QuizProgressHeader
        current={currentIndex + 1}
        total={questions.length}
        label={translate('quiz.questions')}
        onExit={onExit}
      />

      {/* 2. BODY CONTENT */}
      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: 10,
          paddingBottom: 24,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">
          {/* QUESTION CARD */}
          <View className="mb-4 rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5">
            <View className="mb-3 flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <EditIcon size={16} color={surface.isDark ? '#FCD34D' : '#D97706'} />
                <Text className="font-inter text-[12px] font-bold tracking-wider text-amber-600 uppercase dark:text-amber-300">
                  {translate('quiz.fill_missing_word')}
                </Text>
              </View>

              <Pressable
                onPress={handlePlayAudio}
                accessibilityRole="button"
                accessibilityLabel={translate('quiz.listen_sentence')}
                hitSlop={6}
                className={cn(
                  'size-11 items-center justify-center rounded-xl border active:bg-pressed',
                  isSpeaking
                    ? 'border-primary-300 bg-primary-100 dark:border-primary-500/40 dark:bg-primary-500/15'
                    : 'border-line bg-surface-raised',
                )}
              >
                <VolumeIcon size={20} color={isSpeaking ? surface.action : surface.textMuted} />
              </Pressable>
            </View>

            {/* Prompt sentence */}
            <Text className="font-nunito text-[20px] leading-relaxed font-extrabold text-mascot-navy dark:text-neutral-50">
              {checkState === 'IDLE'
                ? currentQ?.prompt
                : currentQ?.prompt.replace(/_{2,}/g, () => correctAnswerText)}
            </Text>
            {meaning || pattern ? (
              <View className="mt-3 rounded-xl bg-info-50 px-3 py-2 dark:bg-info-900/30">
                <Text className="font-inter text-[15px] font-semibold text-info-800 dark:text-info-200">
                  {meaning
                    ? translate('quiz.meaning_hint', { meaning })
                    : translate('quiz.spelling_hint', { pattern })}
                </Text>
              </View>
            ) : null}
          </View>

          {/* TEXT INPUT AREA */}
          <View className="mb-4 rounded-2xl border-2 border-line bg-surface p-4">
            <Text className="mb-2 font-inter text-[12px] font-bold text-muted-foreground uppercase">
              {translate('quiz.enter_word')}
            </Text>
            <TextInput
              value={inputText}
              onChangeText={text => {
                setInputText(text);
                setAnswerNotice(null);
              }}
              onSubmitEditing={handleCheck}
              returnKeyType="done"
              accessibilityLabel={translate('quiz.enter_word')}
              placeholder={translate('quiz.fill_placeholder')}
              placeholderTextColor={surface.textMuted}
              editable={checkState === 'IDLE' && !checkMutation.isPending && !answerLocked}
              autoCapitalize="none"
              autoCorrect={false}
              className={cn(
                'min-h-12 rounded-xl border-2 px-4 py-2 font-nunito text-[16px] font-bold text-mascot-navy dark:text-neutral-50',
                checkState === 'IDLE'
                  ? 'border-line bg-surface-raised focus:border-info-700 dark:focus:border-info-300'
                  : checkState === 'CORRECT'
                    ? 'border-success-500 bg-success-50 text-success-800 dark:bg-success-500/15 dark:text-success-300'
                    : 'border-error-500 bg-error-50 text-error-800 dark:bg-error-500/15 dark:text-error-300',
              )}
            />
          </View>
        </View>
      </ScrollView>

      {/* 3. STATIC BOTTOM CHECK BUTTON (IDLE) */}
      {checkState === 'IDLE' && (
        <View className="border-t border-line bg-surface p-4">
          {answerNotice && (
            <Text
              accessibilityLiveRegion="polite"
              className="mb-3 text-center font-inter text-[13px] font-semibold text-neutral-600 dark:text-neutral-300"
            >
              {answerNotice === 'UNCONFIRMED'
                ? translate('quiz.answer_unconfirmed')
                : translate('quiz.answer_send_error')}
            </Text>
          )}
          <Pressable
            onPress={handleCheck}
            disabled={!inputText.trim() || checkMutation.isPending}
            accessibilityRole="button"
            className={cn(
              'h-13 w-full flex-row items-center justify-center gap-2 rounded-2xl border-b-4',
              inputText.trim() && !checkMutation.isPending
                ? 'border-amber-700 bg-amber-500 active:translate-y-px'
                : 'border-disabled-edge bg-disabled',
            )}
          >
            {checkMutation.isPending ? (
              <ActivityIndicator size="small" color="#451A03" />
            ) : (
              <>
                <Text
                  className={cn(
                    'font-nunito text-[16px] font-extrabold uppercase',
                    inputText.trim() ? 'text-amber-950' : 'text-on-disabled',
                  )}
                >
                  {answerLocked ? translate('quiz.resend') : translate('quiz.check')}
                </Text>
                <ArrowRightIcon
                  size={18}
                  color={inputText.trim() ? '#451A03' : surface.isDark ? '#A3AAB6' : '#5F6577'}
                />
              </>
            )}
          </Pressable>
        </View>
      )}

      {/* 4. FEEDBACK (SUBMITTED) */}
      {checkState !== 'IDLE' && (
        <View
          className={cn(
            'border-t-2 p-5',
            checkState === 'CORRECT'
              ? 'border-success-500 bg-success-50 dark:bg-success-500/15'
              : 'border-error-500 bg-error-50 dark:bg-error-500/15',
          )}
        >
          <View className="mb-4 flex-row items-center gap-3">
            <View
              className={cn(
                'size-10 items-center justify-center rounded-full',
                checkState === 'CORRECT' ? 'bg-success-700' : 'bg-error-700',
              )}
            >
              {checkState === 'CORRECT' ? (
                <CheckCircleIcon size={24} color="#FFFFFF" />
              ) : (
                <XCircleIcon size={24} color="#FFFFFF" />
              )}
            </View>

            <View className="flex-1">
              <Text
                className={cn(
                  'font-nunito text-[18px] font-extrabold',
                  checkState === 'CORRECT'
                    ? 'text-success-800 dark:text-success-300'
                    : 'text-error-800 dark:text-error-300',
                )}
              >
                {checkState === 'CORRECT'
                  ? translate('quiz.correct_celebration')
                  : translate('quiz.incorrect_encouragement')}
              </Text>
              {checkState === 'INCORRECT' && correctAnswerText && (
                <Text className="mt-0.5 font-inter text-[13px] font-medium text-error-700 dark:text-error-300">
                  {translate('quiz.correct_answer')}{' '}
                  <Text className="font-bold text-error-900 dark:text-error-300">
                    {correctAnswerText}
                  </Text>
                </Text>
              )}
            </View>
          </View>

          <Pressable
            onPress={handleNext}
            disabled={finishQuiz.isPending}
            accessibilityRole="button"
            className={cn(
              'h-13 w-full flex-row items-center justify-center gap-2 rounded-2xl border-b-4 active:translate-y-px',
              checkState === 'CORRECT'
                ? 'border-success-800 bg-success-700'
                : 'border-error-800 bg-error-600',
              finishQuiz.isPending && 'opacity-70',
            )}
          >
            {finishQuiz.isPending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text className="font-nunito text-[16px] font-extrabold text-white uppercase">
                  {nextIndex === -1 ? translate('quiz.completed') : translate('quiz.continue')}
                </Text>
                <ArrowRightIcon size={18} color="#FFFFFF" />
              </>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
