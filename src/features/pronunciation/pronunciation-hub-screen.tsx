import type { Href } from 'expo-router';
import type { DailyFocusResponse, LessonSummaryDto, UnitDto } from './types';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { Button, FocusAwareStatusBar, Pressable, SafeAreaView, ScreenHeader, Text } from '@/components/ui';
import { CheckCircleIcon, ChevronRightIcon, MicIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { usePronunciationCurriculum, usePronunciationDailyFocus } from './api';
import { localizeLessonTitle, localizeUnitDescription, localizeUnitTitle } from './i18n';

export function PronunciationHubScreen() {
  const router = useRouter();
  const surface = useSurface();
  const curriculumQuery = usePronunciationCurriculum();
  const dailyQuery = usePronunciationDailyFocus();

  const [expandedUnitId, setExpandedUnitId] = React.useState<number | null>(null);
  const hasInitializedUnit = React.useRef(false);

  const curriculum = curriculumQuery.data;
  const daily = dailyQuery.data;

  React.useEffect(() => {
    if (hasInitializedUnit.current || !curriculum?.units.length)
      return;
    hasInitializedUnit.current = true;
    const firstPending = curriculum.units.find(u => u.lessons.some(l => !l.passed)) ?? curriculum.units[0];
    setExpandedUnitId(firstPending.id);
  }, [curriculum]);

  const refreshing = curriculumQuery.isRefetching || dailyQuery.isRefetching;
  const onRefresh = () => {
    void curriculumQuery.refetch();
    void dailyQuery.refetch();
  };

  if (curriculumQuery.isLoading && !curriculum) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background"
      >
        <FocusAwareStatusBar />
        <ScreenHeader title={translate('pronunciation.hub_title')} onBack={() => router.back()} />
        <View className="flex-1 items-center justify-center px-6">
          <ActivityIndicator size="large" color={surface.action} />
        </View>
      </SafeAreaView>
    );
  }

  if (curriculumQuery.isError && !curriculum) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1, backgroundColor: surface.background }}
        className="flex-1 bg-background"
      >
        <FocusAwareStatusBar />
        <ScreenHeader title={translate('pronunciation.hub_title')} onBack={() => router.back()} />
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
            {translate('pronunciation.error_load')}
          </Text>
          <Button
            className="mt-5 px-6"
            label={translate('word_detail.retry')}
            variant="primary"
            onPress={onRefresh}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: surface.background }}
      className="flex-1 bg-background"
    >
      <FocusAwareStatusBar />

      <ScreenHeader
        title={translate('pronunciation.hub_title')}
        onBack={() => router.back()}
        right={curriculum
          ? (
              <View className="rounded-full bg-surface-raised px-3 py-1">
                <Text className="font-nunito text-xs font-black text-mascot-navy dark:text-white">
                  {`${curriculum.completedLessons}/${curriculum.totalLessons}`}
                </Text>
              </View>
            )
          : undefined}
      />

      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 32, paddingTop: 14 }}
        showsVerticalScrollIndicator={false}
        refreshControl={(
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={surface.action}
          />
        )}
      >
        {daily && (
          <DailyFocusHero
            daily={daily}
            onStartDaily={() => router.push('/pronunciation/daily' as Href)}
            onOpenLesson={id => router.push(`/pronunciation/${id}` as Href)}
          />
        )}

        <Text className="mt-6 mb-3 font-nunito text-base font-black text-mascot-navy dark:text-white">
          {translate('pronunciation.units_title')}
        </Text>

        <View className="gap-3">
          {curriculum?.units.map(unit => (
            <UnitSection
              key={unit.id}
              unit={unit}
              expanded={expandedUnitId === unit.id}
              onToggle={() => setExpandedUnitId(prev => (prev === unit.id ? null : unit.id))}
              onSelectLesson={id => router.push(`/pronunciation/${id}` as Href)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DailyFocusHero({
  daily,
  onStartDaily,
  onOpenLesson,
}: {
  daily: DailyFocusResponse;
  onStartDaily: () => void;
  onOpenLesson: (id: number) => void;
}) {
  const surface = useSurface();
  const hasWords = daily.words.length > 0;
  const completedAll = daily.totalCount > 0 && daily.doneCount >= daily.totalCount;

  return (
    <View className="rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="font-nunito text-xl font-black text-mascot-navy dark:text-white">
            {translate('pronunciation.daily_title')}
          </Text>
          <Text className="mt-1 font-inter text-xs/5 text-neutral-500 dark:text-neutral-400">
            {translate('pronunciation.daily_subtitle')}
          </Text>
        </View>

        <View className="rounded-full bg-surface-raised px-3 py-1">
          <Text
            className={`font-nunito text-xs font-black ${
              completedAll
                ? 'text-primary-700 dark:text-primary-300'
                : 'text-mascot-navy dark:text-white'
            }`}
          >
            {`${daily.doneCount}/${daily.totalCount}`}
          </Text>
        </View>
      </View>

      {hasWords
        ? (
            <View className="mt-3.5 flex-row flex-wrap gap-1.5">
              {daily.words.map(item => (
                <Pressable
                  key={item.text}
                  accessibilityRole="button"
                  onPress={onStartDaily}
                  className="min-h-[38px] flex-row items-center gap-1.5 rounded-xl bg-surface-raised px-2.5 py-1.5 active:bg-pressed"
                >
                  {item.doneToday && (
                    <CheckCircleIcon width={13} height={13} color="#58CC02" />
                  )}
                  <Text className="font-nunito text-xs font-black text-mascot-navy dark:text-neutral-100">
                    {item.text}
                  </Text>
                  {item.bestScore !== null && (
                    <Text className="font-inter text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                      {`${item.bestScore}%`}
                    </Text>
                  )}
                </Pressable>
              ))}
            </View>
          )
        : (
            <Text className="mt-3 font-inter text-xs text-neutral-500 dark:text-neutral-400">
              {translate('pronunciation.daily_empty')}
            </Text>
          )}

      {daily.weakPhonemes.length > 0 && (
        <View className="mt-4">
          <Text className="mb-2 font-inter text-[11px] font-bold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">
            {translate('pronunciation.weak_phonemes_title')}
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {daily.weakPhonemes.map(wp => (
              <Pressable
                key={wp.phoneme}
                accessibilityRole="button"
                disabled={!wp.suggestedLessonId}
                onPress={() => {
                  if (wp.suggestedLessonId)
                    onOpenLesson(wp.suggestedLessonId);
                }}
                className="min-h-[36px] flex-row items-center gap-1.5 rounded-xl border border-rose-300/80 bg-rose-50/70 px-2.5 py-1 active:bg-rose-100/70 dark:border-rose-500/30 dark:bg-rose-500/15"
              >
                <Text className="font-nunito text-xs font-black text-rose-700 dark:text-rose-300">
                  {`/${wp.phoneme}/`}
                </Text>
                <Text className="font-inter text-[11px] font-bold text-neutral-600 dark:text-neutral-300">
                  {`${wp.avgScore}%`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {hasWords && (
        <Button
          className="mt-4"
          variant="primary"
          size="lg"
          fullWidth
          icon={<MicIcon width={18} height={18} color={surface.onBrand} />}
          label={completedAll
            ? translate('pronunciation.daily_done_all')
            : translate('pronunciation.daily_cta')}
          onPress={onStartDaily}
        />
      )}
    </View>
  );
}

function UnitSection({
  unit,
  expanded,
  onToggle,
  onSelectLesson,
}: {
  unit: UnitDto;
  expanded: boolean;
  onToggle: () => void;
  onSelectLesson: (id: number) => void;
}) {
  const surface = useSurface();
  const doneCount = unit.lessons.filter(l => l.passed).length;

  return (
    <View className="overflow-hidden rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface">
      <Pressable
        accessibilityRole="button"
        onPress={onToggle}
        className="min-h-[64px] flex-row items-center justify-between gap-3 px-4 py-3.5 active:bg-pressed"
      >
        <View className="min-w-0 flex-1">
          <Text className="font-nunito text-[15px] font-black text-mascot-navy dark:text-white" numberOfLines={1}>
            {`${unit.sortOrder}. ${localizeUnitTitle(unit.code, unit.title)}`}
          </Text>
          <Text className="mt-0.5 font-inter text-xs text-neutral-500 dark:text-neutral-400" numberOfLines={1}>
            {localizeUnitDescription(unit.code, unit.description)}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <View className="rounded-full bg-surface-raised px-2.5 py-1">
            <Text className="font-inter text-xs font-bold text-neutral-600 dark:text-neutral-300">
              {`${doneCount}/${unit.lessons.length}`}
            </Text>
          </View>
          <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
            <ChevronRightIcon width={18} height={18} color={surface.textMuted} />
          </View>
        </View>
      </Pressable>

      {expanded && unit.lessons.map(lesson => (
        <LessonRow key={lesson.id} lesson={lesson} onPress={() => onSelectLesson(lesson.id)} />
      ))}
    </View>
  );
}

function LessonRow({ lesson, onPress }: { lesson: LessonSummaryDto; onPress: () => void }) {
  const surface = useSurface();
  const phonemeSummary = lesson.targetPhonemes.slice(0, 2).join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[60px] flex-row items-center justify-between gap-3 border-t border-line px-4 py-3 active:bg-pressed"
    >
      <View className="min-w-0 flex-1">
        <View className="flex-row items-center gap-2">
          {Boolean(phonemeSummary) && (
            <Text className="font-inter text-xs font-bold text-info-600 dark:text-sky-300">
              {`/${phonemeSummary}/`}
            </Text>
          )}
          <Text className="shrink font-nunito text-[15px] font-black text-mascot-navy dark:text-white" numberOfLines={1}>
            {localizeLessonTitle(lesson.code, lesson.title)}
          </Text>
        </View>
        <Text className="mt-0.5 font-inter text-xs text-neutral-500 dark:text-neutral-400">
          {`${lesson.completedItems}/${lesson.totalItems}${lesson.bestScore !== null ? ` · ${lesson.bestScore}%` : ''}`}
        </Text>
      </View>

      {lesson.passed
        ? <CheckCircleIcon width={18} height={18} color="#58CC02" />
        : <ChevronRightIcon width={18} height={18} color={surface.textMuted} />}
    </Pressable>
  );
}
