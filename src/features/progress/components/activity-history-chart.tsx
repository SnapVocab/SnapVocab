import type { HistoryBucket, HistoryPeriod } from '../types';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/ui';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { useProgressHistory } from '../api';
import { formatDate, formatRange, historyWindow, vietnamToday } from '../utils';
import { Bone, SectionError, SkeletonPulse } from './progress-primitives';

const RANGES: { period: HistoryPeriod; count: number }[] = [
  { period: 'DAY', count: 7 },
  { period: 'DAY', count: 30 },
  { period: 'WEEK', count: 12 },
  { period: 'MONTH', count: 12 },
];

const CHART_HEIGHT = 84;
const SKELETON_BARS = ['h-10', 'h-16', 'h-8', 'h-20', 'h-14', 'h-[72px]', 'h-12'];
// Screen width minus the page, section and card padding around the bars (dp).
const CARD_INSET = 78;
// Rough width of one bucket label at font scale 1, pill padding included (dp, 11px bold).
const LABEL_WIDTH = { weekday: 28, date: 42, month: 60 }; // month: "Tháng 12" in Vietnamese

function formatBucketLabel(date: string, language: string, style: 'weekday' | 'date' | 'month') {
  const parsed = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return date;
  }
  if (style === 'month') {
    // No-break space: a one-line label must never break "Tháng 12" and show only "Tháng".
    return parsed
      .toLocaleDateString(language, { month: 'short', timeZone: 'UTC' })
      .replace(/ /g, ' ');
  }
  if (style === 'date') {
    return formatDate(date).slice(0, 5);
  }
  // Vietnamese labels come from the day number: ICU builds disagree on "Th 2" vs "Thứ 2".
  if (language.startsWith('vi')) {
    const day = parsed.getUTCDay();
    return day === 0 ? 'CN' : `T${day + 1}`;
  }
  return parsed.toLocaleDateString(language, { weekday: 'short', timeZone: 'UTC' });
}

export function ActivityHistoryChart() {
  const { t, i18n } = useTranslation();
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const [rangeIndex, setRangeIndex] = useState(0);
  // 0 = the window ending today; each step back is one whole window earlier.
  const [offset, setOffset] = useState(0);
  // Store the key, not the bucket: a refetch must update the detail along with the bar.
  const [selectedStart, setSelectedStart] = useState<string | null>(null);

  const { period, count } = RANGES[rangeIndex];
  const surface = useSurface();
  const today = vietnamToday();
  const span = historyWindow(RANGES[rangeIndex], offset, today);
  const query = useProgressHistory(period, span.from, span.to);
  const visible = [...(query.data?.buckets ?? [])]
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
    .slice(-count);
  const selectedIndex = visible.findIndex(bucket => bucket.periodStart === selectedStart);
  const selected = visible[selectedIndex];
  const describeBucket = (bucket: HistoryBucket) => {
    let date = formatDate(bucket.periodStart);
    if (period !== 'DAY') {
      const end = new Date(`${bucket.periodStart}T12:00:00Z`);
      if (period === 'WEEK') end.setUTCDate(end.getUTCDate() + 6);
      else end.setUTCMonth(end.getUTCMonth() + 1, 0);
      const last = end.toISOString().slice(0, 10);
      date = formatRange(bucket.periodStart, last < span.to ? last : span.to);
    }
    return t('progressUx.bucket', {
      date,
      events: t('progressUx.eventCount', { count: bucket.eventCount }),
      days: t('progressUx.activeDayCount', { count: bucket.activeDays }),
    });
  };
  const total = visible.reduce((sum, bucket) => sum + bucket.eventCount, 0);
  const max = Math.max(1, ...visible.map(bucket => bucket.eventCount));

  // Label every `labelEvery`-th bar, counted back from the newest so today keeps its label; a label uses the width
  // of the bars it skips. How many fit depends on the phone's width and its font size setting, so it is computed.
  const labelStyle = period === 'MONTH' ? 'month' : visible.length <= 7 ? 'weekday' : 'date';
  const column = Math.max(1, (screenWidth - CARD_INSET) / Math.max(1, visible.length));
  const fit = (LABEL_WIDTH[labelStyle] * fontScale) / column;
  // A centered label needs `fit` columns; the newest is pinned to the right edge, so its neighbour needs half again.
  const labelEvery = fit <= 1 ? 1 : Math.ceil(fit * 1.5);
  // Counts above bars only when the widest one fits its column; otherwise tapping a bar shows it.
  const showCounts = column >= (String(max).length * 7 + 6) * fontScale;

  const move = (next: number) => {
    setOffset(next);
    setSelectedStart(null);
  };

  return (
    <View className="mb-4 gap-2.5 px-1 pt-1">
      <Text className="font-nunito text-base font-bold text-neutral-800 dark:text-neutral-200">
        {t('progressUx.history')}
      </Text>

      {/* Range length */}
      <View
        accessibilityRole="tablist"
        className="flex-row rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800"
      >
        {RANGES.map((range, index) => {
          const isActive = index === rangeIndex;
          return (
            <Pressable
              key={`${range.period}-${range.count}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                setRangeIndex(index);
                move(0);
              }}
              hitSlop={{ top: 8, bottom: 8 }}
              className={`flex-1 items-center rounded-lg px-1 py-1.5 ${isActive ? 'bg-white shadow-xs dark:bg-neutral-700' : ''}`}
            >
              {/* w-full: sized to its own text, Android can measure "7 ngày" a pixel short and hide "ngày". */}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`w-full text-center font-inter text-xs font-bold ${isActive ? 'text-mascot-navy dark:text-white' : 'text-neutral-600 dark:text-neutral-300'}`}
              >
                {t(`progressUx.${range.period}`, { count: range.count })}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Which window: step back through history, forward up to today */}
      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('progressUx.prevRange')}
          onPress={() => move(offset + 1)}
          hitSlop={6}
          className="size-9 items-center justify-center rounded-xl bg-neutral-100 active:opacity-70 dark:bg-neutral-800"
        >
          <ChevronLeftIcon width={16} height={16} color={surface.textMuted} />
        </Pressable>
        <Text
          testID="history-range"
          numberOfLines={1}
          adjustsFontSizeToFit
          className="flex-1 text-center font-inter text-[13px] font-bold text-neutral-700 dark:text-neutral-200"
        >
          {formatRange(span.from, span.to)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('progressUx.nextRange')}
          accessibilityState={{ disabled: offset === 0 }}
          disabled={offset === 0}
          onPress={() => move(offset - 1)}
          hitSlop={6}
          className={`size-9 items-center justify-center rounded-xl bg-neutral-100 active:opacity-70 dark:bg-neutral-800 ${offset === 0 ? 'opacity-40' : ''}`}
        >
          <ChevronRightIcon width={16} height={16} color={surface.textMuted} />
        </Pressable>
      </View>

      {query.isLoading ? (
        <SkeletonPulse className="gap-3 rounded-2xl border border-line bg-surface p-3.5">
          <Bone className="h-4 w-1/2" />
          <View className="h-27.5 flex-row items-end justify-around border-b border-line pb-1">
            {SKELETON_BARS.map(height => (
              <Bone key={height} className={`w-5 ${height}`} />
            ))}
          </View>
        </SkeletonPulse>
      ) : query.isError ? (
        <SectionError message={t('progressUx.error')} onRetry={() => void query.refetch()} />
      ) : total === 0 ? (
        <View className="items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface p-4">
          <Text className="text-center font-nunito text-sm font-extrabold text-neutral-800 dark:text-neutral-200">
            {t('progressUx.historyEmpty')}
          </Text>
          <Text className="text-center font-inter text-[13px] text-neutral-500 dark:text-neutral-400">
            {t('progressUx.historyHint')}
          </Text>
        </View>
      ) : (
        <View className="gap-2.5 rounded-2xl border border-line bg-surface p-3.5">
          <Text className="font-nunito text-sm font-black text-neutral-900 dark:text-white">
            {t('progressUx.activityTotal', { count: total })}
          </Text>

          <View className="flex-row items-end pt-2">
            {visible.map((bucket, index) => {
              const isToday = period === 'DAY' && bucket.periodStart === today;
              const isSelected = selectedStart === bucket.periodStart;
              const hasLabel = (visible.length - 1 - index) % labelEvery === 0;
              // A wide label under the newest bar would stick out of the card: pin it to the right edge.
              const pinRight = labelEvery > 1 && index === visible.length - 1;
              // Linear so bars compare honestly; 1px floor keeps a tiny non-zero visible. Zero = gray baseline.
              const barHeight = bucket.eventCount
                ? Math.max(1, Math.round((bucket.eventCount / max) * CHART_HEIGHT))
                : 2;

              return (
                <Pressable
                  key={bucket.periodStart}
                  testID={`history-bucket-${bucket.periodStart}`}
                  accessibilityRole="button"
                  accessibilityLabel={describeBucket(bucket)}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setSelectedStart(bucket.periodStart)}
                  hitSlop={4}
                  className="flex-1 items-center"
                >
                  {/* No adjustsFontSizeToFit in columns: a shrunk line is shorter and drops its bar out of line. */}
                  <Text
                    numberOfLines={1}
                    className={`mb-1 font-inter text-[11px] ${
                      isSelected
                        ? 'font-black text-primary-800 dark:text-primary-400'
                        : 'font-medium text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {showCounts ? bucket.eventCount : ' '}
                  </Text>

                  {/* The axis line runs under the bars, above the labels. */}
                  <View
                    style={{ height: CHART_HEIGHT }}
                    className="w-full items-center justify-end border-b border-line"
                  >
                    <View
                      style={{
                        height: barHeight,
                        width: '62%',
                        maxWidth: 24,
                        // No backgroundColor key at all for zero: an undefined one overrides the className color.
                        ...(bucket.eventCount > 0 && {
                          backgroundColor: isToday ? '#58CC02' : isSelected ? '#4CAD02' : '#7DD634',
                        }),
                      }}
                      className={`rounded-t-[3px] ${bucket.eventCount > 0 ? '' : 'bg-neutral-300 dark:bg-neutral-600'}`}
                    />
                  </View>

                  {/* A label may be wider than its own bar: it spans the unlabeled bars beside it. */}
                  <View
                    style={{ width: `${(hasLabel ? labelEvery : 1) * 100}%` }}
                    className={`mt-1.5 ${pinRight ? 'items-end self-end' : 'items-center'}`}
                  >
                    <View
                      className={`rounded-md px-1 py-0.5 ${!hasLabel ? '' : isToday ? 'bg-primary-800' : isSelected ? 'bg-neutral-100 dark:bg-neutral-800' : ''}`}
                    >
                      <Text
                        numberOfLines={1}
                        className={`text-center font-inter text-[11px] font-bold ${
                          isToday
                            ? 'text-white'
                            : isSelected
                              ? 'text-neutral-900 dark:text-white'
                              : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {hasLabel
                          ? formatBucketLabel(bucket.periodStart, i18n.language, labelStyle)
                          : ' '}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {selected && (
            <View className="flex-row items-center rounded-xl bg-neutral-50 p-2.5 dark:bg-neutral-800/60">
              <Text
                accessibilityLiveRegion="polite"
                className="flex-1 font-inter text-[13px] text-neutral-700 dark:text-neutral-200"
              >
                {describeBucket(selected)}
              </Text>
              {column < 48 &&
                visible.length > 1 &&
                ([-1, 1] as const).map(step => {
                  const target = visible[selectedIndex + step];
                  const Icon = step < 0 ? ChevronLeftIcon : ChevronRightIcon;
                  return (
                    <Pressable
                      key={step}
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        step < 0 ? 'progressUx.previousBucket' : 'progressUx.nextBucket',
                      )}
                      accessibilityState={{ disabled: !target }}
                      disabled={!target}
                      className={`size-12 items-center justify-center ${target ? '' : 'opacity-40'}`}
                      onPress={() => setSelectedStart(target.periodStart)}
                    >
                      <Icon width={16} height={16} color={surface.textMuted} />
                    </Pressable>
                  );
                })}
            </View>
          )}
        </View>
      )}
    </View>
  );
}
