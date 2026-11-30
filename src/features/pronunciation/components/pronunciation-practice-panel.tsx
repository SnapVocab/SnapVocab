import type { PronunciationAssessResponse } from '../types';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { CheckCircleIcon, MicIcon, RotateCwIcon, SparklesIcon, VolumeIcon } from '@/components/ui/icons';
import { useColorMode } from '@/components/ui/surface';
import { useTts } from '@/lib/hooks';
import { translate } from '@/lib/i18n';
import { useAssessPronunciation } from '../api';
import { useVoiceRecorder } from '../hooks/use-voice-recorder';
import { PhonemeScoreStrip, scoreTone } from './phoneme-score-strip';

export type PracticeTarget = {
  text: string;
  ipa?: string | null;
  meaningVi?: string | null;
  itemType?: 'WORD' | 'SENTENCE' | string;
  wordId?: number | null;
  lessonItemId?: number | null;
  bestScore?: number | null;
};

type Props = {
  target: PracticeTarget;
  compact?: boolean;
  onAssessed?: (result: PronunciationAssessResponse) => void;
};

export function PronunciationPracticePanel({ target, compact = false, onAssessed }: Props) {
  const isDark = useColorMode() === 'dark';
  const { speak, isPlaying } = useTts({ lang: 'en' });
  const assess = useAssessPronunciation();
  const [result, setResult] = React.useState<PronunciationAssessResponse | null>(null);
  const [assessError, setAssessError] = React.useState<string | null>(null);

  React.useEffect(() => {
    setResult(null);
    setAssessError(null);
  }, [target.text, target.lessonItemId]);

  const submitAudio = React.useCallback(async (audio: { uri: string; name: string; mimeType: string } | null) => {
    if (!audio)
      return;
    setAssessError(null);
    try {
      const res = await assess.mutateAsync({
        uri: audio.uri,
        name: audio.name,
        mimeType: audio.mimeType,
        referenceText: target.text,
        wordId: target.wordId,
        lessonItemId: target.lessonItemId,
      });
      setResult(res);
      onAssessed?.(res);
    }
    catch (err: any) {
      const serverMsg = err?.response?.data?.message;
      setAssessError(serverMsg || translate('pronunciation.error_assess'));
    }
  }, [assess, target.text, target.wordId, target.lessonItemId, onAssessed]);

  const recorder = useVoiceRecorder((audio) => {
    void submitAudio(audio);
  });

  const handleToggleMic = async () => {
    if (assess.isPending)
      return;
    setAssessError(null);
    recorder.clearError();

    if (recorder.isRecording) {
      const audio = await recorder.stopRecording();
      await submitAudio(audio);
      return;
    }
    await recorder.startRecording();
  };

  const isSentence = target.itemType === 'SENTENCE' || target.text.includes(' ');
  const tone = result ? scoreTone(result.displayScore) : null;
  const bestToShow = result ? Math.max(target.bestScore ?? 0, result.displayScore) : target.bestScore;

  return (
    <View className="w-full">
      {/* Target Word / Sentence Stage */}
      <View className="rounded-3xl border-2 border-slate-200 bg-white p-5 dark:border-[#24324B] dark:bg-[#131D31]">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            {isSentence && (
              <View className="rounded-full bg-teal-100 px-2.5 py-1 dark:bg-teal-500/20">
                <Text className="font-inter text-[11px] font-bold text-teal-800 dark:text-teal-200">
                  {translate('pronunciation.sentence_badge')}
                </Text>
              </View>
            )}
            {bestToShow !== null && bestToShow !== undefined && bestToShow > 0 && (
              <View className="flex-row items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
                {bestToShow >= 75 && (
                  <CheckCircleIcon width={13} height={13} color={isDark ? '#34D399' : '#059669'} />
                )}
                <Text className="font-inter text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  {translate('pronunciation.best_score', { score: bestToShow })}
                </Text>
              </View>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translate('pronunciation.listen_sample')}
            onPress={() => speak(target.text, { lang: 'en' })}
            className={`min-h-[44px] flex-row items-center gap-1.5 rounded-full border-2 border-b-4 px-3.5 py-1.5 active:translate-y-px ${
              isPlaying
                ? 'border-sky-400 bg-sky-100 dark:border-sky-500 dark:bg-sky-500/20'
                : 'border-sky-200 bg-sky-50 dark:border-sky-700/60 dark:bg-sky-950/50'
            }`}
          >
            <VolumeIcon width={16} height={16} color={isDark ? '#38BDF8' : '#0284C7'} />
            <Text className="font-inter text-xs font-bold text-sky-700 dark:text-sky-300">
              {translate('pronunciation.listen_sample')}
            </Text>
          </Pressable>
        </View>

        <Text
          className={`mt-4 font-nunito font-black text-mascot-navy dark:text-white ${
            isSentence ? 'text-xl/7' : compact ? 'text-3xl/9' : 'text-4xl/11'
          }`}
        >
          {target.text}
        </Text>

        {Boolean(target.ipa) && (
          <Text className="mt-1.5 font-inter text-base font-semibold tracking-wide text-teal-700 dark:text-teal-300">
            {target.ipa}
          </Text>
        )}

        {Boolean(target.meaningVi) && (
          <Text className="mt-2 font-inter text-sm/5 font-medium text-slate-600 dark:text-slate-300">
            {target.meaningVi}
          </Text>
        )}
      </View>

      {/* Tactile Microphone Action Stage */}
      <View className="mt-4 items-center">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translate('pronunciation.tap_to_record')}
          onPress={() => void handleToggleMic()}
          disabled={assess.isPending}
          className={`min-h-[68px] w-full flex-row items-center justify-center gap-3 rounded-2xl border-2 border-b-4 px-6 py-4 active:translate-y-[2px] ${
            recorder.isRecording
              ? 'border-rose-700 bg-rose-500 dark:border-rose-700 dark:bg-rose-500'
              : assess.isPending
                ? 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-800'
                : 'border-teal-800 bg-teal-600 dark:border-teal-600 dark:bg-[#2DD4BF]'
          }`}
        >
          {assess.isPending
            ? (
                <>
                  <ActivityIndicator color={isDark ? '#E2E8F0' : '#0F172A'} />
                  <Text className="font-nunito text-base font-black text-slate-700 dark:text-slate-200">
                    {translate('pronunciation.analyzing')}
                  </Text>
                </>
              )
            : recorder.isRecording
              ? (
                  <>
                    <View className="size-3 rounded-full bg-white" />
                    <Text className="font-nunito text-base font-black text-white">
                      {translate('pronunciation.recording_hint', { sec: recorder.durationSec })}
                    </Text>
                  </>
                )
              : (
                  <>
                    <MicIcon width={22} height={22} color={isDark ? '#0B2B27' : '#FFFFFF'} />
                    <Text
                      className={`font-nunito text-base font-black ${
                        isDark ? 'text-[#0B2B27]' : 'text-white'
                      }`}
                    >
                      {result ? translate('pronunciation.retry') : translate('pronunciation.tap_to_record')}
                    </Text>
                  </>
                )}
        </Pressable>

        {(recorder.error || assessError) && (
          <View className="mt-3 w-full rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 dark:border-rose-500/40 dark:bg-rose-950/40">
            <Text className="font-inter text-xs/5 font-semibold text-rose-700 dark:text-rose-200">
              {recorder.error || assessError}
            </Text>
          </View>
        )}
      </View>

      {/* Assessment Result */}
      {result && tone && (
        <View className="mt-4 rounded-3xl border-2 border-slate-200 bg-white px-5 py-4 dark:border-[#24324B] dark:bg-[#131D31]">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3">
              <View className={`min-h-[54px] min-w-[68px] items-center justify-center rounded-2xl border px-3 py-1.5 ${tone.chip}`}>
                <Text className={`font-nunito text-2xl font-black ${tone.scoreText}`}>
                  {`${result.displayScore}%`}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                  {result.feedbackVi}
                </Text>
              </View>
            </View>
          </View>

          {result.xpAwarded > 0 && (
            <View className="mt-3 flex-row items-center gap-1.5 self-start rounded-full bg-amber-100 px-3 py-1 dark:bg-amber-500/20">
              <SparklesIcon width={14} height={14} color={isDark ? '#FBBF24' : '#B45309'} />
              <Text className="font-nunito text-xs font-black text-amber-800 dark:text-amber-200">
                {translate('pronunciation.xp_earned', { xp: result.xpAwarded })}
              </Text>
            </View>
          )}

          {result.isSentence && (
            <View className="mt-3 flex-row gap-2">
              <MiniMetric label={translate('pronunciation.accuracy')} value={result.accuracyScore} />
              <MiniMetric label={translate('pronunciation.fluency')} value={result.fluencyScore} />
              <MiniMetric label={translate('pronunciation.completeness')} value={result.completenessScore} />
            </View>
          )}

          <PhonemeScoreStrip phonemes={result.phonemes} showLegend={!compact} />

          <Pressable
            accessibilityRole="button"
            onPress={() => void handleToggleMic()}
            className="mt-4 min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2.5 active:bg-slate-200 dark:bg-slate-800 dark:active:bg-slate-700"
          >
            <RotateCwIcon width={15} height={15} color={isDark ? '#E2E8F0' : '#334155'} />
            <Text className="font-inter text-xs font-bold text-slate-700 dark:text-slate-200">
              {translate('pronunciation.retry')}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-800/70">
      <Text className="font-inter text-[11px] font-medium text-slate-500 dark:text-slate-400">
        {label}
      </Text>
      <Text className="mt-0.5 font-nunito text-sm font-black text-mascot-navy dark:text-white">
        {`${value}%`}
      </Text>
    </View>
  );
}
