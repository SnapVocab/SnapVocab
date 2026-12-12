import type { ProgressSummaryDTO } from '../types';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { formatCount } from '@/lib/format-count';
import { SRS_ENABLED } from '../utils';
import { CardSkeleton } from './progress-primitives';

const VALUE = 'font-nunito text-2xl font-black';
const LABEL =
  'text-center font-inter text-[13px]/4 font-semibold text-neutral-500 dark:text-neutral-400';

export type AccuracyStatsCardProps = {
  summary?: ProgressSummaryDTO;
  isLoading?: boolean;
};

export function AccuracyStatsCard({ summary, isLoading }: AccuracyStatsCardProps) {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  if (isLoading || !summary) {
    return <CardSkeleton titled rows={1} />;
  }

  // reviewCount counts SRS review events, which nothing records until SRS exists.
  const hasData =
    summary.accuracy !== null ||
    summary.completedQuizCount > 0 ||
    (SRS_ENABLED && summary.reviewCount > 0);

  if (!hasData) {
    return (
      <View className="mb-3 gap-2 px-1 pt-1">
        <Text className="font-nunito text-base font-bold text-neutral-800 dark:text-neutral-200">
          {t('progressUx.performance')}
        </Text>
        <View className="gap-1.5 rounded-2xl border border-line bg-surface p-3.5">
          <Text className="font-nunito text-sm font-extrabold text-neutral-800 dark:text-neutral-200">
            {t('progressUx.noPerformanceData')}
          </Text>
          <Text className="font-inter text-[13px] text-neutral-500 dark:text-neutral-400">
            {t('progressUx.performanceEmptyHint')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/study/quiz-setup')}
            hitSlop={{ top: 14, bottom: 14, right: 12 }}
            className="mt-0.5 self-start"
          >
            <Text className="font-nunito text-[13px] font-extrabold text-primary-800 dark:text-primary-400">
              {t('progressUx.tryQuizLink')}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="mb-3 gap-2.5 px-1 pt-1">
      <Text className="font-nunito text-base font-bold text-neutral-800 dark:text-neutral-200">
        {t('progressUx.performance')}
      </Text>

      {/* Quiz count is already in the Activity row (unless SRS replaces it there with "due"). */}
      <View className="flex-row divide-x divide-line rounded-2xl border border-line bg-surface p-3.5">
        <View className="flex-1 items-center px-2">
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            className={`${VALUE} text-primary-700 dark:text-primary-400`}
          >
            {summary.accuracy !== null ? `${Math.round(summary.accuracy * 100)}%` : '--'}
          </Text>
          <Text className={LABEL}>{t('progressUx.accuracy')}</Text>
        </View>

        {SRS_ENABLED && (
          <>
            <View className="flex-1 items-center px-2">
              <Text
                accessibilityLabel={summary.completedQuizCount.toLocaleString(i18n.language)}
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`${VALUE} text-neutral-900 dark:text-white`}
              >
                {formatCount(summary.completedQuizCount, i18n.language)}
              </Text>
              <Text className={LABEL}>{t('progressUx.quizzes')}</Text>
            </View>
            <View className="flex-1 items-center px-2">
              <Text
                accessibilityLabel={summary.reviewCount.toLocaleString(i18n.language)}
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`${VALUE} text-neutral-900 dark:text-white`}
              >
                {formatCount(summary.reviewCount, i18n.language)}
              </Text>
              <Text className={LABEL}>{t('progressUx.reviews')}</Text>
            </View>
          </>
        )}
      </View>

      {/* Lifetime and weighted by question units; the history period tabs do not filter it. */}
      <Text className="font-inter text-xs text-neutral-500 dark:text-neutral-400">
        {t('progressUx.accuracyScope')}
      </Text>

      {summary.accuracy === null && (
        <Text className="font-inter text-xs text-neutral-500 dark:text-neutral-400">
          {t('progressUx.accuracyHint')}
        </Text>
      )}
    </View>
  );
}
