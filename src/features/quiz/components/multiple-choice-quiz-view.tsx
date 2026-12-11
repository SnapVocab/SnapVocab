/* eslint-disable max-lines-per-function */
import type { QuizPlayDTO } from '../types';
import * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, Text, useSurface } from '@/components/ui';
import { ArrowRightIcon, CheckCircleIcon, VolumeIcon, XCircleIcon } from '@/components/ui/icons';
import { Snapy } from '@/components/ui/snapy';
import { useTts } from '@/lib/hooks/use-tts';
import { translate } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useCheckQuestion } from '../api/quiz-api';
import { useExpiredSessionHandler } from '../hooks/use-expired-session-handler';
import { useFinishQuiz } from '../hooks/use-finish-quiz';
import { classifyQuizError, firstUnresolvedIndex } from '../utils';
import { generateIdempotencyKey } from '../utils/idempotency';
import { ListeningPrompt } from './listening-prompt';
import { QuizProgressHeader } from './quiz-progress-header';

type CheckState = 'IDLE' | 'CORRECT' | 'INCORRECT';

export type MultipleChoiceQuizViewProps = {
  quiz: QuizPlayDTO;
  onExit: () => void;
  /** Reload the session from the server when it moved on (graded elsewhere, terminal). */
  onResync: () => void;
};

/** Also plays LISTENING quizzes: the prompt is a sound to hear and the options are English spellings. */
export function MultipleChoiceQuizView({ quiz, onExit, onResync }: MultipleChoiceQuizViewProps) {
  const surface = useSurface();
  const reducedMotion = useReducedMotion();
  const questions = quiz.questions || [];
  const listening = quiz.mode === 'LISTENING';

  // Resume at the first question the server has not graded (D18); the Session screen handles "all graded".
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, firstUnresolvedIndex(questions)),
  );
  const [selectedOptKey, setSelectedOptKey] = useState<string | null>(null);
  const [checkState, setCheckState] = useState<CheckState>('IDLE');
  const [correctAnswerText, setCorrectAnswerText] = useState<string>('');
  const [correctOptionKey, setCorrectOptionKey] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  // UNCONFIRMED: the check may have been committed, so the answer stays locked until the same
  // request (same key + same option) is confirmed. REJECTED: nothing was written, pick again.
  const [answerNotice, setAnswerNotice] = useState<'UNCONFIRMED' | 'REJECTED' | null>(null);
  const answerLocked = answerNotice === 'UNCONFIRMED';

  const { speak, isPlaying: isSpeaking, failed: audioFailed } = useTts();
  // LISTENING: the meaning arrives with the grade; "Hiện từ" is the way out when no sound plays.
  const [meaning, setMeaning] = useState<string | null>(null);
  const [wordShown, setWordShown] = useState(false);

  const currentQ = questions[currentIndex] || questions[0];

  const nextIndex = firstUnresolvedIndex(questions, currentIndex);
  const prompt = currentQ?.prompt ?? '';

  // Play once per question; manual replay and slow playback remain available.
  useEffect(() => {
    if (!listening || !prompt) return;
    const timer = setTimeout(() => speak(prompt, { lang: 'en' }), 250);
    return () => clearTimeout(timer);
  }, [listening, currentQ?.questionId, prompt, speak]);

  const checkMutation = useCheckQuestion();
  const finishQuiz = useFinishQuiz(quiz.quizId, onResync);
  const handleExpiredSession = useExpiredSessionHandler();

  const handleCheck = () => {
    if (!selectedOptKey || checkState !== 'IDLE' || checkMutation.isPending || !currentQ) return;

    checkMutation.mutate(
      {
        questionId: currentQ.questionId,
        data: { optionKey: selectedOptKey },
        idempotencyKey,
      },
      {
        onSuccess: data => {
          const isCorrect = data.correct;
          setAnswerNotice(null);
          setCheckState(isCorrect ? 'CORRECT' : 'INCORRECT');
          setCorrectAnswerText(data.correctAnswer);
          setCorrectOptionKey(data.correctOptionKey || null);
          setMeaning(data.meaning ?? null);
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
            setAnswerNotice('UNCONFIRMED'); // same key + same locked option on retry
          }
        },
      },
    );
  };

  const handleNext = () => {
    if (nextIndex === -1) {
      finishQuiz.finish();
      return;
    }
    setCurrentIndex(nextIndex);
    setSelectedOptKey(null);
    setCheckState('IDLE');
    setCorrectAnswerText('');
    setCorrectOptionKey(null);
    setMeaning(null);
    setWordShown(false);
    setIdempotencyKey(generateIdempotencyKey()); // New key for next question
  };

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background" edges={['top', 'bottom']}>
      <QuizProgressHeader
        current={currentIndex + 1}
        total={questions.length}
        label={translate('quiz.questions')}
        onExit={onExit}
      />

      {/* 2. QUESTION & OPTIONS AREA */}
      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">
          <View className="my-1.5 items-center">
            <Snapy
              pose={
                checkState === 'IDLE'
                  ? 'tap_trung'
                  : checkState === 'CORRECT'
                    ? 'nhay_len'
                    : 'bat_ngo'
              }
              animation={
                reducedMotion
                  ? 'none'
                  : checkState === 'IDLE'
                    ? 'idle'
                    : checkState === 'CORRECT'
                      ? 'celebrate'
                      : 'shake'
              }
              style={{ width: 105, height: 105 }}
            />
          </View>

          <View>
            <View className="mb-2 flex-row items-center justify-between gap-2">
              <Text className="shrink font-inter text-[13px] font-bold tracking-wide text-muted-foreground uppercase">
                {listening
                  ? translate('quiz.listening_prompt')
                  : quiz.direction === 'VI_EN'
                    ? translate('quiz.choose_english_word')
                    : translate('quiz.choose_vietnamese_meaning')}
              </Text>
            </View>

            {listening ? (
              <ListeningPrompt
                word={prompt}
                revealed={checkState !== 'IDLE' || wordShown}
                meaning={checkState !== 'IDLE' ? meaning : null}
                playing={isSpeaking}
                failed={audioFailed}
                onPlay={() => speak(prompt, { lang: 'en' })}
                onPlaySlow={() => speak(prompt, { lang: 'en', slow: true })}
                onShowWord={() => setWordShown(true)}
              />
            ) : (
              <View className="mb-1.5 flex-row items-center justify-between rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface p-4">
                <View className="flex-1 pr-2">
                  <Text className="font-nunito text-[28px] leading-tight font-extrabold text-mascot-navy dark:text-neutral-50">
                    {currentQ?.prompt}
                  </Text>
                </View>

                <Pressable
                  onPress={() =>
                    speak(currentQ?.prompt || '', {
                      lang: quiz.direction === 'VI_EN' ? 'vi' : 'en',
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={translate('quiz.listen_pronunciation')}
                  hitSlop={6}
                  className={cn(
                    'size-12 items-center justify-center rounded-2xl border active:bg-pressed',
                    isSpeaking
                      ? 'scale-105 border-primary-300 bg-primary-100 dark:border-primary-500/40 dark:bg-primary-500/15'
                      : 'border-info-200 bg-info-50 dark:border-info-500/40 dark:bg-info-500/15',
                  )}
                >
                  <VolumeIcon
                    size={24}
                    color={isSpeaking ? surface.action : surface.isDark ? '#7CD3F9' : '#0B8FCE'}
                  />
                </Pressable>
              </View>
            )}
          </View>

          {/* 3. ANSWER OPTIONS */}
          <View accessibilityRole="radiogroup" className="mt-3 gap-2">
            {currentQ?.options?.map((opt, idx) => {
              const isSelected = selectedOptKey === opt.key;
              const isSubmitted = checkState !== 'IDLE';
              const correct =
                isSubmitted &&
                (isSelected ? checkState === 'CORRECT' : opt.key === correctOptionKey);
              const wrong = isSelected && checkState === 'INCORRECT';
              const disabled = isSubmitted || checkMutation.isPending || answerLocked;
              const resultLabel = correct
                ? translate('quiz.option_correct')
                : wrong
                  ? translate('quiz.option_wrong')
                  : '';
              const letter = String.fromCharCode(65 + idx);

              return (
                <Pressable
                  key={opt.key}
                  onPress={() => {
                    setSelectedOptKey(opt.key);
                    setAnswerNotice(null);
                  }}
                  disabled={disabled}
                  accessibilityRole="radio"
                  accessibilityLabel={[letter, opt.label, resultLabel].filter(Boolean).join(', ')}
                  accessibilityState={{ checked: isSelected, disabled }}
                  className={cn(
                    'min-h-12 flex-row items-center gap-3 rounded-2xl border-2 px-3 py-2',
                    correct
                      ? 'border-success-700 bg-success-50 dark:border-success-300 dark:bg-success-500/15'
                      : wrong
                        ? 'border-error-700 bg-error-50 dark:border-error-300 dark:bg-error-500/15'
                        : isSelected
                          ? 'border-info-700 bg-surface dark:border-info-300'
                          : 'border-line bg-surface',
                  )}
                >
                  <Text className="font-nunito text-[14px] font-bold text-muted-foreground">
                    {letter}
                  </Text>
                  <View className="flex-1">
                    <Text className="font-inter text-[15px] font-bold text-foreground">
                      {opt.label}
                    </Text>
                    {!!resultLabel && (
                      <Text className="text-[13px] font-semibold text-foreground">
                        {resultLabel}
                      </Text>
                    )}
                  </View>
                  {correct ? (
                    <CheckCircleIcon size={20} color={surface.isDark ? '#86EFAC' : '#166534'} />
                  ) : wrong ? (
                    <XCircleIcon size={20} color={surface.isDark ? '#FCA5A5' : '#991B1B'} />
                  ) : (
                    <View
                      className={cn(
                        'size-5 items-center justify-center rounded-full border-2',
                        isSelected
                          ? 'border-info-700 dark:border-info-300'
                          : 'border-muted-foreground',
                      )}
                    >
                      {isSelected && (
                        <View className="size-2.5 rounded-full bg-info-700 dark:bg-info-300" />
                      )}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* 4. STATIC CHECK BUTTON (IDLE) */}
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
            disabled={!selectedOptKey || checkMutation.isPending}
            accessibilityRole="button"
            className={cn(
              'h-13 w-full flex-row items-center justify-center gap-2 rounded-2xl border-b-4',
              selectedOptKey && !checkMutation.isPending
                ? 'border-brand-edge bg-brand active:translate-y-px active:bg-brand-pressed'
                : 'border-disabled-edge bg-disabled',
            )}
          >
            {checkMutation.isPending ? (
              <ActivityIndicator size="small" color={surface.onBrand} />
            ) : (
              <>
                <Text
                  className={cn(
                    'font-nunito text-[16px] font-extrabold uppercase',
                    selectedOptKey ? 'text-on-brand' : 'text-on-disabled',
                  )}
                >
                  {answerLocked ? translate('quiz.resend') : translate('quiz.check')}
                </Text>
                <ArrowRightIcon
                  size={18}
                  color={selectedOptKey ? surface.onBrand : surface.isDark ? '#A3AAB6' : '#5F6577'}
                />
              </>
            )}
          </Pressable>
        </View>
      )}

      {/* 5. FEEDBACK (SUBMITTED) */}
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
                checkState === 'CORRECT' ? 'bg-success-500' : 'bg-error-500',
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
