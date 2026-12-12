import type { ProgressSummaryDTO, StreakDTO } from '../types';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { formatCount } from '@/lib/format-count';
import { SRS_ENABLED } from '../utils';
import { Bone, SkeletonPulse } from './progress-primitives';

export type QuickOverviewRowProps = {
  summary?: ProgressSummaryDTO;
  streak?: StreakDTO;
  isLoading?: boolean;
};

const VALUE = 'font-nunito text-2xl font-black';
const LABEL =
  'text-center font-inter text-[13px]/4 font-semibold text-neutral-500 dark:text-neutral-400';

export function QuickOverviewRow({ summary, streak, isLoading = false }: QuickOverviewRowProps) {
  const { t, i18n } = useTranslation();

  if (isLoading && !summary && !streak) {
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
  if (!summary && !streak) {
    return null;
  }

  // Without SRS, "due" is structurally 0; show the quiz count the backend actually tracks.
  const saved = summary?.savedWords ?? summary?.totalWords;
  const workload = SRS_ENABLED ? summary?.dueCount : summary?.completedQuizCount;
  const metrics = [
    {
      label: t(
        summary && summary.savedWords == null
          ? 'progressUx.libraryLabel'
          : 'progressUx.overviewSaved',
      ),
      value: saved,
      color: 'text-neutral-900 dark:text-white',
    },
    {
      label: t('progressUx.overviewStreak'),
      value: streak?.currentStreak,
      color: 'text-mascot-700 dark:text-mascot-500',
    },
    {
      label: t(SRS_ENABLED ? 'progressUx.overviewDue' : 'progressUx.quizzes'),
      value: workload,
      color:
        SRS_ENABLED && workload
          ? 'text-amber-800 dark:text-amber-400'
          : 'text-neutral-900 dark:text-white',
    },
  ];
  // "Activity" group: how much you do. Results (accuracy) live in AccuracyStatsCard.
  // Numbers shrink to fit (never wrap) so large counts and large system fonts stay inside their column.
  return (
    <View className="mb-3 gap-2 px-1 pt-1">
      <Text className="font-nunito text-base font-bold text-neutral-800 dark:text-neutral-200">
        {t('progressUx.quickOverview')}
      </Text>
      <View className="flex-row divide-x divide-line rounded-2xl border border-line bg-surface p-3.5 shadow-2xs">
        {metrics.map(({ label, value, color }) => (
          <View key={label} className="flex-1 items-center px-2">
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              accessibilityLabel={value?.toLocaleString(i18n.language)}
              className={`${VALUE} ${color}`}
            >
              {value == null ? '–' : formatCount(value, i18n.language)}
            </Text>
            <Text className={LABEL}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
