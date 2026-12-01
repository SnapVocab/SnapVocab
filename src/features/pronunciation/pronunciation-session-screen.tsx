import type { PracticeTarget } from './components/pronunciation-practice-panel';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { BackButton, Button, FocusAwareStatusBar, Pressable, SafeAreaView, Text } from '@/components/ui';
import { Snapy } from '@/components/ui/snapy';
import { useColorMode, useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { usePronunciationDailyFocus, usePronunciationLessonItems } from './api';
import { PronunciationPracticePanel } from './components/pronunciation-practice-panel';

export function PronunciationSessionScreen() {
  const router = useRouter();
  const isDark = useColorMode() === 'dark';
  const surface = useSurface();
  const { id: rawParam } = useLocalSearchParams<{ id: string }>();

  const isDaily = rawParam === 'daily';
  const numericLessonId = isDaily ? null : Number(rawParam);

  const [page, setPage] = React.useState(0);
  const [index, setIndex] = React.useState(0);
  const [practicedKeys, setPracticedKeys] = React.useState<Set<string>>(() => new Set());

  const dailyQuery = usePronunciationDailyFocus();
  const lessonQuery = usePronunciationLessonItems(numericLessonId, page, 10);

  const targets: PracticeTarget[] = React.useMemo(() => {
    if (isDaily) {
      return (dailyQuery.data?.words ?? []).map(w => ({
        text: w.text,
        ipa: w.ipa,
        meaningVi: w.meaningVi,
        itemType: 'WORD',
        wordId: w.wordId,
        lessonItemId: null,
        bestScore: w.bestScore,
      }));
    }
    return (lessonQuery.data?.items ?? []).map(item => ({
      text: item.text,
      ipa: item.ipa,
      meaningVi: item.meaningVi,
      itemType: item.itemType,
      wordId: item.wordId,
      lessonItemId: item.itemId,
      bestScore: item.bestScore,
    }));
  }, [isDaily, dailyQuery.data, lessonQuery.data]);

  const loading = isDaily ? dailyQuery.isLoading : lessonQuery.isLoading;
  const hasError = isDaily ? dailyQuery.isError : lessonQuery.isError;
  const currentTarget = targets[index];

  const handleLoadMore = () => {
    setPage(p => p + 1);
    setIndex(0);
  };

  const title = isDaily
    ? translate('pronunciation.daily_title')
    : (lessonQuery.data?.lessonTitle ?? translate('pronunciation.hub_title'));

  const tipVi = isDaily ? null : lessonQuery.data?.tipVi;
  const hasMore = !isDaily && Boolean(lessonQuery.data?.hasMore);

  if (loading && targets.length === 0) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background"
      >
        <FocusAwareStatusBar />
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={isDark ? '#2DD4BF' : '#0D9488'} />
        </View>
      </SafeAreaView>
    );
  }

  if (hasError && targets.length === 0) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background p-6"
      >
        <FocusAwareStatusBar />
        <BackButton onPress={() => router.back()} />
        <View className="flex-1 items-center justify-center">
          <Text className="text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
            {translate('pronunciation.error_load')}
          </Text>
          <Button
            className="mt-5 px-6"
            label={translate('word_detail.retry')}
            variant="primary"
            onPress={() => {
              if (isDaily)
                void dailyQuery.refetch();
              else void lessonQuery.refetch();
            }}
          />
        </View>
      </SafeAreaView>
    );
  }

  const allCompletedInSet = targets.length > 0 && practicedKeys.size >= targets.length;

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: surface.background }}
      className="flex-1 bg-background"
    >
      <FocusAwareStatusBar />

      {/* Header */}
      <View className="flex-row items-center justify-between gap-2 px-4 py-2">
        <BackButton onPress={() => router.back()} />
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className="font-nunito text-lg font-black text-mascot-navy dark:text-white"
          >
            {title}
          </Text>
          {targets.length > 0 && (
            <Text className="font-inter text-xs font-semibold text-slate-500 dark:text-slate-400">
              {translate('pronunciation.item_progress', {
                current: Math.min(index + 1, targets.length),
                total: targets.length,
              })}
            </Text>
          )}
        </View>
      </View>

      {/* Progress Strip */}
      {targets.length > 0 && (
        <View className="mx-5 mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <View
            className="h-full rounded-full bg-teal-600 dark:bg-[#2DD4BF]"
            style={{ width: `${Math.round(((index + 1) / targets.length) * 100)}%` }}
          />
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {Boolean(tipVi) && (
          <View className="mb-4 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3 dark:border-teal-500/30 dark:bg-teal-950/30">
            <Text className="font-inter text-[11px] font-bold tracking-wide text-teal-800 uppercase dark:text-teal-300">
              {translate('pronunciation.tip_label')}
            </Text>
            <Text className="mt-1 font-inter text-xs/5 font-medium text-slate-700 dark:text-slate-200">
              {tipVi}
            </Text>
          </View>
        )}

        {targets.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
            contentContainerStyle={{ gap: 8 }}
          >
            {targets.map((item, idx) => {
              const active = idx === index;
              const done = practicedKeys.has(item.text) || (item.bestScore ?? 0) >= 75;
              return (
                <Pressable
                  key={`${item.text}-${idx}`}
                  accessibilityRole="button"
                  onPress={() => setIndex(idx)}
                  className={`min-h-[40px] flex-row items-center gap-1.5 rounded-full border px-3.5 py-1.5 ${
                    active
                      ? 'border-teal-600 bg-teal-600 dark:border-[#2DD4BF] dark:bg-[#2DD4BF]'
                      : done
                        ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/15'
                        : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-[#131D31]'
                  }`}
                >
                  <Text
                    className={`font-inter text-xs font-bold ${
                      active
                        ? isDark ? 'text-[#0B2B27]' : 'text-white'
                        : done
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.text.length > 16 ? `${item.text.slice(0, 14)}…` : item.text}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {currentTarget
          ? (
              <PronunciationPracticePanel
                target={currentTarget}
                onAssessed={() => {
                  setPracticedKeys((prev) => {
                    const next = new Set(prev);
                    next.add(currentTarget.text);
                    return next;
                  });
                }}
              />
            )
          : (
              <View className="items-center py-12">
                <Snapy pose="happy" animation="none" style={{ width: 96, height: 96 }} />
                <Text className="mt-4 text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
                  {translate('pronunciation.session_done_title')}
                </Text>
              </View>
            )}

        {/* Item Navigation */}
        {targets.length > 0 && (
          <View className="mt-5 flex-row gap-3">
            <Button
              className="flex-1"
              variant="outline"
              label={translate('pronunciation.prev_item')}
              disabled={index <= 0}
              onPress={() => setIndex(i => Math.max(0, i - 1))}
            />
            {index < targets.length - 1
              ? (
                  <Button
                    className="flex-1"
                    variant="primary"
                    label={translate('pronunciation.next_item')}
                    onPress={() => setIndex(i => Math.min(targets.length - 1, i + 1))}
                  />
                )
              : hasMore
                ? (
                    <Button
                      className="flex-1"
                      variant="primary"
                      label={lessonQuery.isFetching
                        ? translate('pronunciation.loading_more')
                        : translate('pronunciation.load_more')}
                      onPress={handleLoadMore}
                    />
                  )
                : (
                    <Button
                      className="flex-1"
                      variant="primary"
                      label={translate('pronunciation.session_done_cta')}
                      onPress={() => router.back()}
                    />
                  )}
          </View>
        )}

        {allCompletedInSet && (
          <View className="mt-5 items-center rounded-3xl border-2 border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-500/30 dark:bg-emerald-950/30">
            <Snapy pose="proud" animation="bounce_in" style={{ width: 88, height: 88 }} />
            <Text className="mt-3 text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
              {translate('pronunciation.session_done_title')}
            </Text>
            <Text className="mt-1 text-center font-inter text-xs/5 text-slate-600 dark:text-slate-300">
              {translate('pronunciation.session_done_desc')}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
