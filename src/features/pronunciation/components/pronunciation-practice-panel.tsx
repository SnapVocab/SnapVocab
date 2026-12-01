import type { PronunciationAssessResponse } from '../types';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { CheckCircleIcon, MicIcon, SparklesIcon, VolumeIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { useTts } from '@/lib/hooks';
import { translate } from '@/lib/i18n';
import { useAssessPronunciation } from '../api';
import { useVoiceRecorder } from '../hooks/use-voice-recorder';
import { localizeFeedback } from '../i18n';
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
  onBusyChange?: (busy: boolean) => void;
};

export function PronunciationPracticePanel({ target, compact = false, onAssessed, onBusyChange }: Props) {
  const surface = useSurface();
  const { speak, isPlaying } = useTts({ lang: 'en' });
  const assess = useAssessPronunciation();
  const [result, setResult] = React.useState<PronunciationAssessResponse | null>(null);
  const [assessError, setAssessError] = React.useState<string | null>(null);
  const recordingTargetRef = React.useRef<PracticeTarget | null>(null);

  React.useEffect(() => {
    setResult(null);
    setAssessError(null);
  }, [target.text, target.lessonItemId]);

  const submitAudio = React.useCallback(async (audio: { uri: string; name: string; mimeType: string } | null) => {
    const activeTarget = recordingTargetRef.current ?? target;
    recordingTargetRef.current = null;
    if (!audio)
      return;
    setAssessError(null);
    try {
      const res = await assess.mutateAsync({
        uri: audio.uri,
        name: audio.name,
        mimeType: audio.mimeType,
        referenceText: activeTarget.text,
        wordId: activeTarget.wordId,
        lessonItemId: activeTarget.lessonItemId,
      });
      setResult(res);
      onAssessed?.(res);
    }
    catch (err: any) {
      const serverMsg = err?.response?.data?.message;
      setAssessError(serverMsg || translate('pronunciation.error_assess'));
    }
  }, [assess, target, onAssessed]);

  const recorder = useVoiceRecorder((audio) => {
    void submitAudio(audio);
  });

  const isBusy = recorder.isRecording || assess.isPending;

  React.useEffect(() => {
    onBusyChange?.(isBusy);
  }, [isBusy, onBusyChange]);

  React.useEffect(() => () => {
    onBusyChange?.(false);
  }, [onBusyChange]);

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
    recordingTargetRef.current = target;
    const started = await recorder.startRecording();
    if (!started) {
      recordingTargetRef.current = null;
    }
  };

  const isSentence = target.itemType === 'SENTENCE' || target.text.includes(' ');
  const tone = result ? scoreTone(result.displayScore) : null;
  const bestToShow = result ? Math.max(target.bestScore ?? 0, result.displayScore) : target.bestScore;

  return (
    <View className="w-full">
      {/* Target Word / Sentence Stage */}
      <View className="rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            {isSentence && (
              <View className="rounded-full bg-surface-raised px-2.5 py-1">
                <Text className="font-inter text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
                  {translate('pronunciation.sentence_badge')}
                </Text>
              </View>
            )}
            {bestToShow !== null && bestToShow !== undefined && bestToShow > 0 && (
              <View className="flex-row items-center gap-1 rounded-full bg-surface-raised px-2.5 py-1">
                {bestToShow >= 75 && (
                  <CheckCircleIcon width={13} height={13} color="#58CC02" />
                )}
                <Text className="font-inter text-[11px] font-bold text-neutral-700 dark:text-neutral-200">
                  {translate('pronunciation.best_score', { score: bestToShow })}
                </Text>
              </View>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translate('pronunciation.listen_sample')}
            onPress={() => speak(target.text, { lang: 'en' })}
            className={`min-h-[44px] flex-row items-center gap-1.5 rounded-full border px-3.5 py-1.5 active:bg-pressed ${
              isPlaying
                ? 'border-info-500 bg-info-50 dark:border-sky-400/60 dark:bg-sky-500/15'
                : 'border-line bg-surface-raised'
            }`}
          >
            <VolumeIcon width={16} height={16} color={surface.isDark ? '#6DB4DE' : '#0284C7'} />
            <Text className="font-inter text-xs font-bold text-info-700 dark:text-sky-300">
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
          <Text className="mt-1.5 font-inter text-base font-semibold tracking-wide text-info-600 dark:text-sky-300">
            {target.ipa}
          </Text>
        )}

        {Boolean(target.meaningVi) && (
          <Text className="mt-2 font-inter text-sm/5 text-neutral-500 dark:text-neutral-400">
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
          className={`min-h-[64px] w-full flex-row items-center justify-center gap-3 rounded-2xl border-2 border-b-4 px-6 py-4 active:translate-y-[2px] ${
            recorder.isRecording
              ? 'border-danger-700 bg-danger-500 dark:border-[#8A3F3F] dark:bg-[#E07B7B]'
              : assess.isPending
                ? 'border-disabled-edge bg-disabled'
                : 'border-brand-edge bg-brand active:bg-brand-pressed'
          }`}
        >
          {assess.isPending
            ? (
                <>
                  <ActivityIndicator color={surface.text} />
                  <Text className="font-nunito text-base font-extrabold tracking-wide text-on-disabled uppercase">
                    {translate('pronunciation.analyzing')}
                  </Text>
                </>
              )
            : recorder.isRecording
              ? (
                  <>
                    <View className="size-3 rounded-full bg-white dark:bg-[#2E0E0E]" />
                    <Text className="font-nunito text-base font-extrabold tracking-wide text-white uppercase dark:text-[#2E0E0E]">
                      {translate('pronunciation.recording_hint', { sec: recorder.durationSec })}
                    </Text>
                  </>
                )
              : (
                  <>
                    <MicIcon width={20} height={20} color={surface.onBrand} />
                    <Text className="font-nunito text-base font-extrabold tracking-wide text-on-brand uppercase">
                      {result ? translate('pronunciation.retry') : translate('pronunciation.tap_to_record')}
                    </Text>
                  </>
                )}
        </Pressable>

        {(recorder.error || assessError) && (
          <View className="mt-3 w-full rounded-2xl border border-rose-300/80 bg-rose-50/80 px-4 py-3 dark:border-rose-500/30 dark:bg-rose-950/30">
            <Text className="font-inter text-xs/5 font-semibold text-rose-700 dark:text-rose-200">
              {recorder.error || assessError}
            </Text>
          </View>
        )}
      </View>

      {/* Assessment Result */}
      {result && tone && (
        <View className="mt-4 rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1 flex-row items-center gap-3">
              <View className={`min-h-[52px] min-w-[68px] items-center justify-center rounded-2xl border px-3 py-1.5 ${tone.chip}`}>
                <Text className={`font-nunito text-2xl font-black ${tone.scoreText}`}>
                  {`${result.displayScore}%`}
                </Text>
              </View>
              <View className="flex-1">
                <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                  {localizeFeedback(result.displayScore, result.feedbackVi)}
                </Text>
              </View>
            </View>

            {result.xpAwarded > 0 && (
              <View className="flex-row items-center gap-1 rounded-full bg-amber-100/90 px-2.5 py-1 dark:bg-amber-500/20">
                <SparklesIcon width={13} height={13} color={surface.isDark ? '#FBBF24' : '#B45309'} />
                <Text className="font-nunito text-xs font-black text-amber-800 dark:text-amber-200">
                  {translate('pronunciation.xp_earned', { xp: result.xpAwarded })}
                </Text>
              </View>
            )}
          </View>

          {result.isSentence && (
            <View className="mt-3.5 flex-row gap-2">
              <MiniMetric label={translate('pronunciation.accuracy')} value={result.accuracyScore} />
              <MiniMetric label={translate('pronunciation.fluency')} value={result.fluencyScore} />
              <MiniMetric label={translate('pronunciation.completeness')} value={result.completenessScore} />
            </View>
          )}

          <PhonemeScoreStrip phonemes={result.phonemes} showLegend={false} />
        </View>
      )}
    </View>
  );
}

function MiniMetric({ label, value }: { label: string; value: number }) {
  return (
    <View className="flex-1 rounded-xl bg-surface-raised px-3 py-2">
      <Text className="font-inter text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
        {label}
      </Text>
      <Text className="mt-0.5 font-nunito text-sm font-black text-mascot-navy dark:text-white">
        {`${value}%`}
      </Text>
    </View>
  );
}
