import type { Href } from 'expo-router';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { Button, FocusAwareStatusBar, Pressable, SafeAreaView, ScreenHeader, Text } from '@/components/ui';
import { CheckCircleIcon, ChevronRightIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { usePronunciationLessonSets } from './api';
import { localizeLessonTip, localizeLessonTitle } from './i18n';

export function PronunciationLessonScreen() {
  const router = useRouter();
  const surface = useSurface();
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const lessonId = Number(rawId);

  const setsQuery = usePronunciationLessonSets(lessonId);
  const data = setsQuery.data;

  const title = localizeLessonTitle(
    data?.lessonCode,
    data?.lessonTitle ?? translate('pronunciation.hub_title'),
  );
  const tip = localizeLessonTip(data?.lessonCode, data?.tipVi);

  if (setsQuery.isLoading && !data) {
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

  if (setsQuery.isError && !data) {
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
            onPress={() => void setsQuery.refetch()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const nextSetIndex = data?.sets.find(s => !s.passed)?.setIndex;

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
        right={data
          ? (
              <View className="rounded-full bg-surface-raised px-3 py-1">
                <Text className="font-nunito text-xs font-black text-mascot-navy dark:text-white">
                  {`${data.completedSets}/${data.totalSets}`}
                </Text>
              </View>
            )
          : undefined}
      />

      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        refreshControl={(
          <RefreshControl
            refreshing={setsQuery.isRefetching}
            onRefresh={() => void setsQuery.refetch()}
            tintColor={surface.action}
          />
        )}
      >
        {Boolean(tip) && (
          <View className="mb-1 rounded-2xl bg-surface-raised px-4 py-3">
            <Text className="font-inter text-xs/5 text-neutral-600 dark:text-neutral-300">
              {tip}
            </Text>
          </View>
        )}

        {data?.sets.map((set) => {
          const pct = set.totalItems > 0 ? Math.round((set.completedItems / set.totalItems) * 100) : 0;
          const isNext = set.setIndex === nextSetIndex;

          return (
            <Pressable
              key={set.setIndex}
              accessibilityRole="button"
              onPress={() => router.push(`/pronunciation/${data.lessonId}?page=${set.setIndex}` as Href)}
              className={`rounded-2xl border-2 border-b-4 bg-surface p-4 active:bg-pressed ${
                isNext
                  ? 'border-brand/60 border-b-brand-edge'
                  : 'border-line border-b-edge'
              }`}
            >
              <View className="flex-row items-center justify-between gap-3">
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                      {translate('pronunciation.exercise_title', { index: set.setIndex + 1 })}
                    </Text>
                    {set.passed && <CheckCircleIcon width={16} height={16} color="#58CC02" />}
                  </View>

                  {set.previewWords.length > 0 && (
                    <Text
                      numberOfLines={1}
                      className="mt-0.5 font-inter text-xs text-neutral-500 dark:text-neutral-400"
                    >
                      {set.previewWords.join(' · ')}
                    </Text>
                  )}
                </View>

                <View className="flex-row items-center gap-2">
                  <Text className="font-nunito text-xs font-black text-neutral-600 tabular-nums dark:text-neutral-300">
                    {`${set.completedItems}/${set.totalItems}`}
                  </Text>
                  <ChevronRightIcon width={18} height={18} color={surface.textMuted} />
                </View>
              </View>

              <View className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-raised">
                <View
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${pct}%` }}
                />
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
