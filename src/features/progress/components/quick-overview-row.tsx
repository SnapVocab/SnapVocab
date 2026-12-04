import type { ProgressSummaryDTO, StreakDTO } from '../types';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { SRS_ENABLED } from '../utils';
import { Bone, SkeletonPulse } from './progress-primitives';

export type QuickOverviewRowProps = {
  summary?: ProgressSummaryDTO;
  streak?: StreakDTO;
  isLoading?: boolean;
};

const VALUE = 'font-nunito text-2xl font-black';
const LABEL = 'text-center font-inter text-[13px]/4 font-semibold text-neutral-500 dark:text-neutral-400';

export function QuickOverviewRow({ summary, streak, isLoading = false }: QuickOverviewRowProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <SkeletonPulse className="mb-3 gap-2 px-1 pt-1">
        <Bone className="h-4 w-24" />
        <View className="flex-row rounded-2xl border border-line bg-surface p-3.5">
          {[0, 1, 2].map(key => (
            <View key={key} className="flex-1 items-center gap-2 px-2">
              <Bone className="h-7 w-10" />
              <Bone className="h-3 w-16" />
            </View>
          ))}
        </View>
      </SkeletonPulse>
    );
  }
  // A failed query is reported by its own section; never show zeros in its place.
  if (!summary || !streak) {
    return null;
  }

  // Without SRS, "due" is structurally 0; show the quiz count the backend actually tracks.
  const third = SRS_ENABLED
    ? { value: summary.dueCount, label: t('progressUx.overviewDue'), highlight: summary.dueCount > 0 }
    : { value: summary.completedQuizCount, label: t('progressUx.quizzes'), highlight: false };

  // "Activity" group: how much you do. Results (accuracy) live in AccuracyStatsCard.
  // Numbers shrink to fit (never wrap) so large counts and large system fonts stay inside their column.
  return (
    <View className="mb-3 gap-2 px-1 pt-1">
      <Text className="font-nunito text-base font-bold text-neutral-800 dark:text-neutral-200">
        {t('progressUx.quickOverview')}
      </Text>
      <View className="flex-row divide-x divide-line rounded-2xl border border-line bg-surface p-3.5 shadow-2xs">
        {/* Col 1: words the learner saved; system collections they study are not theirs (older servers: library). */}
        <View className="flex-1 items-center px-2">
          <Text numberOfLines={1} adjustsFontSizeToFit className={`${VALUE} text-neutral-900 dark:text-white`}>
            {summary.savedWords ?? summary.totalWords}
          </Text>
          <Text className={LABEL}>{t('progressUx.overviewSaved')}</Text>
        </View>

        {/* Col 2: Streak */}
        <View className="flex-1 items-center px-2">
          <Text numberOfLines={1} adjustsFontSizeToFit className={`${VALUE} text-mascot-700 dark:text-mascot-500`}>
            {streak.currentStreak}
          </Text>
          <Text className={LABEL}>{t('progressUx.overviewStreak')}</Text>
        </View>

        {/* Col 3: Cần ôn (SRS) / Quiz hoàn thành */}
        <View className="flex-1 items-center px-2">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={`${VALUE} ${third.highlight ? 'text-amber-500' : 'text-neutral-900 dark:text-white'}`}
          >
            {third.value}
          </Text>
          <Text className={LABEL}>{third.label}</Text>
        </View>
      </View>
    </View>
  );
}
