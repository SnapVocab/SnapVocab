/* eslint-disable max-lines-per-function */
import type { QuizHistorySummaryResponse, QuizMode } from '../types';
import type { HistoryFilterMode } from '../utils';
import type { TxKeyPath } from '@/lib/i18n';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { twMerge } from 'tailwind-merge';
import { Pressable, ScreenHeader, Text, useSurface } from '@/components/ui';
import {
  ArrowRightIcon,
  EditIcon,
  LayersIcon,
  LayoutGridIcon,
  VolumeIcon,
} from '@/components/ui/icons';
import { Snapy } from '@/components/ui/snapy';
import { translate } from '@/lib/i18n';
import { useInfiniteQuizHistory } from '../api/quiz-api';
import {
  formatQuizAccuracy,
  formatQuizSubmittedDate,
  quizHistoryAction,
} from '../utils';

const FILTER_TABS: { key: HistoryFilterMode; label: TxKeyPath }[] = [
  { key: 'ALL', label: 'quiz.filter_all' },
  { key: 'MCQ', label: 'quiz.multiple_choice' },
  { key: 'MATCHING', label: 'quiz.matching' },
  { key: 'FILL_BLANK', label: 'quiz.fill_blank' },
  { key: 'LISTENING', label: 'quiz.listening' },
];

export function QuizHistoryScreen() {
  const router = useRouter();
  const surface = useSurface();
  const [selectedFilter, setSelectedFilter] = useState<HistoryFilterMode>('ALL');

  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuizHistory(20, selectedFilter === 'ALL' ? undefined : selectedFilter);

  const allItems = useMemo<QuizHistorySummaryResponse[]>(() => {
    if (!data?.pages)
      return [];
    return data.pages.flatMap(page => page.data || []);
  }, [data]);

  const handleCardPress = (item: QuizHistorySummaryResponse) => {
    const action = quizHistoryAction(item.status);
    if (action === 'NONE')
      return;
    router.push({
      pathname: (action === 'RESUME'
        ? '/(app)/study/quiz-session'
        : '/(app)/study/quiz-result') as any,
      params: { quizId: String(item.quizId) },
    });
  };

  const getModeBadge = (type: QuizMode) => {
    switch (type) {
      case 'MCQ':
        return {
          label: translate('quiz.multiple_choice'),
          Icon: LayoutGridIcon,
          iconColor: surface.isDark ? '#A0E063' : '#3C8C00',
          bgClass: 'bg-primary-50 dark:bg-primary-500/15',
          textClass: 'text-primary-700 dark:text-primary-300',
          borderClass: 'border-primary-200 dark:border-primary-500/30',
        };
      case 'MATCHING':
        return {
          label: translate('quiz.matching'),
          Icon: LayersIcon,
          iconColor: surface.isDark ? '#7CD3F9' : '#0B8FCE',
          bgClass: 'bg-info-50 dark:bg-info-500/15',
          textClass: 'text-info-700 dark:text-info-300',
          borderClass: 'border-info-200 dark:border-info-500/30',
        };
      case 'FILL_BLANK':
        return {
          label: translate('quiz.fill_blank'),
          Icon: EditIcon,
          iconColor: surface.isDark ? '#FCD34D' : '#B45309',
          bgClass: 'bg-amber-50 dark:bg-amber-500/15',
          textClass: 'text-amber-700 dark:text-amber-300',
          borderClass: 'border-amber-200 dark:border-amber-500/30',
        };
      case 'LISTENING':
        return {
          label: translate('quiz.listening'),
          Icon: VolumeIcon,
          iconColor: surface.isDark ? '#52DBA0' : '#1C8766',
          bgClass: 'bg-secondary-50 dark:bg-secondary-500/15',
          textClass: 'text-secondary-700 dark:text-secondary-300',
          borderClass: 'border-secondary-200 dark:border-secondary-500/30',
        };
      default:
        return {
          label: type,
          Icon: LayoutGridIcon,
          iconColor: surface.textMuted,
          bgClass: 'bg-surface-raised',
          textClass: 'text-neutral-700 dark:text-neutral-300',
          borderClass: 'border-line',
        };
    }
  };

  const renderHistoryCard = ({ item }: { item: QuizHistorySummaryResponse }) => {
    const modeInfo = getModeBadge(item.mode);
    const action = quizHistoryAction(item.status);
    const accuracy = formatQuizAccuracy(item.accuracy);
    const dateFormatted = formatQuizSubmittedDate(item.completedAt || item.createdAt);
    const ModeIcon = modeInfo.Icon;

    const isHighAccuracy = accuracy >= 80;
    const isMediumAccuracy = accuracy >= 50 && accuracy < 80;

    return (
      <Pressable
        onPress={() => handleCardPress(item)}
        accessibilityRole="button"
        className="mb-3.5 rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface p-4 active:bg-pressed"
      >
        {/* 1. Top Badges: Max 1-2 badges (Mode, Review, Status if IN_PROGRESS) */}
        <View className="mb-3 flex-row items-center gap-2">
          <View
            className={twMerge(
              'flex-row items-center gap-1.5 rounded-lg border px-2.5 py-1',
              modeInfo.bgClass,
              modeInfo.borderClass,
            )}
          >
            <ModeIcon width={13} height={13} color={modeInfo.iconColor} />
            <Text className={twMerge('font-nunito text-[11px] font-extrabold', modeInfo.textClass)}>
              {modeInfo.label}
            </Text>
          </View>

          {item.status === 'IN_PROGRESS' && (
            <View className="rounded-lg bg-amber-100 px-2.5 py-1 dark:bg-amber-950/40">
              <Text className="font-nunito text-[11px] font-bold text-amber-800 dark:text-amber-300">
                {translate('quiz.status_in_progress')}
              </Text>
            </View>
          )}

          {item.status === 'CANCELLED' && (
            <View className="rounded-lg bg-surface-raised px-2.5 py-1">
              <Text className="font-nunito text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
                {translate('quiz.status_cancelled')}
              </Text>
            </View>
          )}

          {item.status === 'EXPIRED' && (
            <View className="rounded-lg bg-surface-raised px-2.5 py-1">
              <Text className="font-nunito text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
                {translate('quiz.status_expired')}
              </Text>
            </View>
          )}
        </View>

        {/* 2. Middle: Topic Name & Timestamp */}
        <View className="mb-1">
          <Text
            numberOfLines={1}
            className="font-nunito text-[17px] font-extrabold text-mascot-navy dark:text-white"
          >
            {item.topicName || translate('quiz.default_topic')}
          </Text>
          <Text className="mt-1 font-inter text-[12px] font-medium text-muted-foreground">
            {dateFormatted}
          </Text>
        </View>

        {/* 3. Divider */}
        <View className="my-3.5 h-px bg-line" />

        {/* 4. Stats Row */}
        <View className="flex-row items-center justify-between">
          {/* Only a COMPLETED quiz has final metrics; null is "no score yet", never 0%. */}
          {item.status !== 'COMPLETED' ? (
            <Text className="font-inter text-[13px] font-bold text-muted-foreground">
              {item.questionCount}
              {item.mode === 'MATCHING' ? ` ${translate('quiz.pairs')}` : ` ${translate('quiz.questions')}`}
              {` · ${translate('quiz.no_score_yet')}`}
            </Text>
          ) : (
            <View className="flex-row items-center gap-3">
              {/* Accuracy tinted surface */}
              <View
                className={twMerge(
                  'min-w-[76px] items-center justify-center rounded-xl px-2.5 py-1.5',
                  isHighAccuracy
                    ? 'bg-emerald-50 dark:bg-emerald-950/40'
                    : isMediumAccuracy
                      ? 'bg-sky-50 dark:bg-sky-950/40'
                      : 'bg-rose-50 dark:bg-rose-950/40',
                )}
              >
                <Text
                  className={twMerge(
                    'font-nunito text-[16px] font-black tracking-tight tabular-nums',
                    isHighAccuracy
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isMediumAccuracy
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-rose-700 dark:text-rose-300',
                  )}
                >
                  {accuracy}
                  %
                </Text>
                <Text
                  className={twMerge(
                    'font-inter text-[11px] font-semibold tracking-wider uppercase',
                    isHighAccuracy
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isMediumAccuracy
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-rose-700 dark:text-rose-300',
                  )}
                >
                  {translate('quiz.accuracy')}
                </Text>
              </View>

              {/* Counts */}
              <View className="gap-0.5">
                <Text className="font-inter text-[13px] font-bold text-neutral-700 tabular-nums dark:text-neutral-200">
                  {item.correctCount ?? 0}
                  /
                  {item.questionCount}
                  {' '}
                  {translate('quiz.correct')}
                  {(item.incorrectCount ?? 0) > 0 && (
                    <Text className="font-semibold text-rose-600 dark:text-rose-400">
                      {' · '}
                      {item.incorrectCount}
                      {' '}
                      {translate('quiz.incorrect')}
                    </Text>
                  )}
                </Text>
              </View>
            </View>
          )}

          {/* Action indicator with clear touch target — an expired session offers no action */}
          {action === 'NONE' ? (
            <View className="min-h-10 flex-row items-center px-1">
              <Text className="font-inter text-[12px] font-bold text-muted-foreground">
                {translate('quiz.cannot_continue')}
              </Text>
            </View>
          ) : (
            <View className="min-h-10 flex-row items-center gap-1 px-1">
              <Text className="font-nunito text-[13px] font-extrabold text-mascot-navy dark:text-neutral-200">
                {action === 'RESUME' ? translate('quiz.resume') : translate('quiz.review')}
              </Text>
              <ArrowRightIcon width={14} height={14} color={surface.text} />
            </View>
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'bottom']}>
      {/* 1. HEADER */}
      <ScreenHeader title={translate('quiz.history_title')} onBack={() => router.back()} />

      {/* 2. FILTER TABS - HORIZONTAL SCROLL CHIPS */}
      <View className="border-b border-line bg-surface py-3">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        >
          {FILTER_TABS.map(tab => (
            <Pressable
              key={tab.key}
              onPress={() => setSelectedFilter(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: selectedFilter === tab.key }}
              hitSlop={4}
              className={twMerge(
                'min-h-10 items-center justify-center rounded-full border px-4 active:bg-pressed',
                selectedFilter === tab.key
                  ? 'border-primary-500 bg-primary-50 dark:border-[#7FA35E] dark:bg-primary-500/15'
                  : 'border-edge bg-surface',
              )}
            >
              <Text
                className={twMerge(
                  'font-nunito text-[13px] font-bold',
                  selectedFilter === tab.key
                    ? 'text-primary-700 dark:text-primary-300'
                    : 'text-neutral-600 dark:text-neutral-300',
                )}
              >
                {translate(tab.label)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* 3. LIST OF CARDS */}
      {isLoading
        ? (
            <View className="flex-1 items-center justify-center">
              <ActivityIndicator size="large" color={surface.action} />
              <Text className="mt-3 font-inter text-[14px] text-muted-foreground">
                {translate('quiz.history_loading')}
              </Text>
            </View>
          )
        : isError
          ? (
              <View className="flex-1 items-center justify-center p-6">
                <Text className="text-center font-nunito text-[16px] font-bold text-neutral-600 dark:text-neutral-300">
                  {translate('quiz.history_error')}
                </Text>
                <Pressable
                  onPress={() => refetch()}
                  accessibilityRole="button"
                  className="mt-4 min-h-11 justify-center rounded-xl border-b-4 border-brand-edge bg-brand px-5 py-2.5 active:translate-y-[2px] active:bg-brand-pressed"
                >
                  <Text className="font-nunito text-[14px] font-bold text-on-brand">{translate('quiz.retry')}</Text>
                </Pressable>
              </View>
            )
          : (
              <FlatList
                data={allItems}
                keyExtractor={item => String(item.quizId)}
                renderItem={renderHistoryCard}
                contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
                showsVerticalScrollIndicator={false}
                refreshControl={(
                  <RefreshControl
                    refreshing={isRefetching}
                    onRefresh={refetch}
                    tintColor={surface.action}
                  />
                )}
                onEndReached={() => {
                  if (hasNextPage && !isFetchingNextPage) {
                    fetchNextPage();
                  }
                }}
                onEndReachedThreshold={0.4}
                ListFooterComponent={
                  isFetchingNextPage
                    ? (
                        <View className="items-center py-4">
                          <ActivityIndicator size="small" color={surface.action} />
                        </View>
                      )
                    : null
                }
                ListEmptyComponent={(
                  <View className="items-center justify-center py-16">
                    <Snapy pose="suy_nghi" animation="idle" style={{ width: 110, height: 110 }} />
                    <Text className="mt-4 font-nunito text-[18px] font-extrabold text-mascot-navy dark:text-white">
                      {selectedFilter === 'ALL'
                        ? translate('quiz.history_empty_title')
                        : translate('quiz.history_empty_filtered', { mode: translate(FILTER_TABS.find(t => t.key === selectedFilter)?.label ?? 'quiz.title') })}
                    </Text>
                    <Text className="mt-1 px-6 text-center font-inter text-[14px] text-muted-foreground">
                      {translate('quiz.history_empty_body')}
                    </Text>
                    <Pressable
                      onPress={() => router.push('/(app)/study/quiz-setup' as any)}
                      accessibilityRole="button"
                      className="mt-6 min-h-12 justify-center rounded-2xl border-b-4 border-brand-edge bg-brand px-6 py-3.5 active:translate-y-[2px] active:bg-brand-pressed"
                    >
                      <Text className="font-nunito text-[15px] font-extrabold text-on-brand uppercase">
                        {translate('quiz.start_quiz_now')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              />
            )}
    </SafeAreaView>
  );
}

export default QuizHistoryScreen;
