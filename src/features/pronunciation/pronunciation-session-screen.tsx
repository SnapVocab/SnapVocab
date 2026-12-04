import type { PracticeTarget } from './components/pronunciation-practice-panel';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { Button, FocusAwareStatusBar, SafeAreaView, ScreenHeader, Text } from '@/components/ui';
import { Snapy } from '@/components/ui/snapy';
import { useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { usePronunciationDailyFocus, usePronunciationLessonItems } from './api';
import { PronunciationPracticePanel } from './components/pronunciation-practice-panel';
import { localizeLessonTip, localizeLessonTitle } from './i18n';

const EXERCISE_SET_SIZE = 7;

export function PronunciationSessionScreen() {
  const router = useRouter();
  const surface = useSurface();
  const { id: rawParam, page: pageParam } = useLocalSearchParams<{ id: string; page?: string }>();

  const isDaily = rawParam === 'daily';
  const numericLessonId = isDaily ? null : Number(rawParam);
  const initialPage = React.useMemo(() => {
    const parsed = Number(pageParam ?? 0);
    return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0;
  }, [pageParam]);

  const [page, setPage] = React.useState(initialPage);
  const [index, setIndex] = React.useState(0);
  const [practicedKeys, setPracticedKeys] = React.useState<Set<string>>(() => new Set());
  const [sessionTargets, setSessionTargets] = React.useState<PracticeTarget[]>([]);
  const [isPracticeBusy, setIsPracticeBusy] = React.useState(false);
  const loadedKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    setPage(initialPage);
  }, [initialPage]);

  const dailyQuery = usePronunciationDailyFocus();
  const lessonQuery = usePronunciationLessonItems(numericLessonId, page, EXERCISE_SET_SIZE);

  const fetchedTargets: PracticeTarget[] = React.useMemo(() => {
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

  const sessionKey = `${rawParam ?? ''}:${page}`;

  React.useEffect(() => {
    loadedKeyRef.current = null;
    setSessionTargets([]);
    setIndex(0);
  }, [sessionKey]);

  React.useEffect(() => {
    if (fetchedTargets.length > 0 && loadedKeyRef.current !== sessionKey) {
      loadedKeyRef.current = sessionKey;
      setSessionTargets(fetchedTargets);
    }
  }, [fetchedTargets, sessionKey]);

  const targets = sessionTargets.length > 0 ? sessionTargets : fetchedTargets;
  const loading = isDaily ? dailyQuery.isLoading : lessonQuery.isLoading;
  const hasError = isDaily ? dailyQuery.isError : lessonQuery.isError;
  const currentTarget = targets[index];

  const handleLoadMore = () => {
    if (isPracticeBusy)
      return;
    setPage(p => p + 1);
  };

  const title = isDaily
    ? translate('pronunciation.daily_title')
    : localizeLessonTitle(
        lessonQuery.data?.lessonCode,
        lessonQuery.data?.lessonTitle ?? translate('pronunciation.hub_title'),
      );

  const tip = isDaily
    ? null
    : localizeLessonTip(lessonQuery.data?.lessonCode, lessonQuery.data?.tipVi);
  const hasMore = !isDaily && Boolean(lessonQuery.data?.hasMore);

  if (loading && targets.length === 0) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background"
      >
        <FocusAwareStatusBar />
        <ScreenHeader title={title} onBack={() => router.back()} />
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={surface.action} />
        </View>
      </SafeAreaView>
    );
  }

  if (hasError && targets.length === 0) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background"
      >
        <FocusAwareStatusBar />
        <ScreenHeader title={title} onBack={() => router.back()} />
        <View className="flex-1 items-center justify-center px-6">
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
  const progressRatio = targets.length > 0 ? Math.round(((index + 1) / targets.length) * 100) : 0;

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: surface.background }}
      className="flex-1 bg-background"
    >
      <FocusAwareStatusBar />

      <ScreenHeader
        title={title}
        onBack={() => router.back()}
        right={targets.length > 0
          ? (
              <View className="rounded-full bg-surface-raised px-3 py-1">
                <Text className="font-nunito text-xs font-black text-mascot-navy dark:text-white">
                  {`${Math.min(index + 1, targets.length)}/${targets.length}`}
                </Text>
              </View>
            )
          : undefined}
      />

      {targets.length > 0 && (
        <View className="mx-5 mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised">
          <View
            className="h-full rounded-full bg-brand"
            style={{ width: `${progressRatio}%` }}
          />
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {Boolean(tip) && (
          <View className="mb-4 rounded-2xl bg-surface-raised px-4 py-3">
            <Text className="font-inter text-xs/5 text-neutral-600 dark:text-neutral-300">
              {tip}
            </Text>
          </View>
        )}

        {currentTarget
          ? (
              <PronunciationPracticePanel
                target={currentTarget}
                onBusyChange={setIsPracticeBusy}
                onAssessed={(res) => {
                  const targetKey = currentTarget.text;
                  setPracticedKeys((prev) => {
                    const next = new Set(prev);
                    next.add(targetKey);
                    return next;
                  });
                  setSessionTargets(prev => prev.map((item, idx) => (
                    idx === index
                      ? { ...item, bestScore: Math.max(item.bestScore ?? 0, res.displayScore) }
                      : item
                  )));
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

        {targets.length > 0 && (
          <View className="mt-5 flex-row gap-3">
            <Button
              className="flex-1"
              variant="secondary"
              label={translate('pronunciation.prev_item')}
              disabled={isPracticeBusy || index <= 0}
              onPress={() => setIndex(i => Math.max(0, i - 1))}
            />
            {index < targets.length - 1
              ? (
                  <Button
                    className="flex-1"
                    variant="primary"
                    label={translate('pronunciation.next_item')}
                    disabled={isPracticeBusy}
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
                        : translate('pronunciation.next_exercise')}
                      disabled={isPracticeBusy || lessonQuery.isFetching}
                      onPress={handleLoadMore}
                    />
                  )
                : (
                    <Button
                      className="flex-1"
                      variant="primary"
                      label={translate('pronunciation.session_done_cta')}
                      disabled={isPracticeBusy}
                      onPress={() => router.back()}
                    />
                  )}
          </View>
        )}

        {allCompletedInSet && (
          <View className="mt-5 items-center rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5">
            <Snapy pose="proud" animation="bounce_in" style={{ width: 88, height: 88 }} />
            <Text className="mt-3 text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
              {translate('pronunciation.session_done_title')}
            </Text>
            <Text className="mt-1 text-center font-inter text-xs/5 text-neutral-500 dark:text-neutral-400">
              {translate('pronunciation.session_done_desc')}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
