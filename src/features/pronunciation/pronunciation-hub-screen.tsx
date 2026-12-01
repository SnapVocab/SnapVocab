import type { Href } from 'expo-router';
import type { DailyFocusResponse, LessonSummaryDto, UnitDto } from './types';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { BackButton, Button, FocusAwareStatusBar, Pressable, SafeAreaView, Text } from '@/components/ui';
import { CheckCircleIcon, ChevronRightIcon, MicIcon, TargetIcon } from '@/components/ui/icons';
import { useColorMode, useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { usePronunciationCurriculum, usePronunciationDailyFocus } from './api';

export function PronunciationHubScreen() {
  const router = useRouter();
  const isDark = useColorMode() === 'dark';
  const surface = useSurface();
  const curriculumQuery = usePronunciationCurriculum();
  const dailyQuery = usePronunciationDailyFocus();

  const refreshing = curriculumQuery.isRefetching || dailyQuery.isRefetching;
  const onRefresh = () => {
    void curriculumQuery.refetch();
    void dailyQuery.refetch();
  };

  if (curriculumQuery.isLoading && !curriculumQuery.data) {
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

  if (curriculumQuery.isError && !curriculumQuery.data) {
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
            onPress={onRefresh}
          />
        </View>
      </SafeAreaView>
    );
  }

  const curriculum = curriculumQuery.data;
  const daily = dailyQuery.data;

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1, backgroundColor: surface.background }}
      className="flex-1 bg-background"
    >
      <FocusAwareStatusBar />

      {/* Top Bar */}
      <View className="flex-row items-center justify-between px-4 py-2">
        <View className="flex-1 flex-row items-center gap-2">
          <BackButton onPress={() => router.back()} />
          <View className="flex-1">
            <Text className="font-nunito text-xl font-black text-mascot-navy dark:text-white">
              {translate('pronunciation.hub_title')}
            </Text>
            {curriculum && (
              <Text className="font-inter text-xs font-semibold text-slate-500 dark:text-slate-400">
                {translate('pronunciation.hub_lessons_done', {
                  done: curriculum.completedLessons,
                  total: curriculum.totalLessons,
                })}
              </Text>
            )}
          </View>
        </View>

        {curriculum && (
          <View className="flex-row items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1.5 dark:bg-teal-500/20">
            <CheckCircleIcon width={14} height={14} color={isDark ? '#2DD4BF' : '#0D9488'} />
            <Text className="font-inter text-xs font-bold text-teal-800 dark:text-teal-200">
              {translate('pronunciation.attempts_count', { count: curriculum.totalPassedAttempts })}
            </Text>
          </View>
        )}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 32, paddingTop: 10 }}
        showsVerticalScrollIndicator={false}
        refreshControl={(
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={isDark ? '#2DD4BF' : '#0D9488'}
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

        <Text className="mt-7 mb-3 font-nunito text-lg font-black text-mascot-navy dark:text-white">
          {translate('pronunciation.units_title')}
        </Text>

        <View className="gap-5">
          {curriculum?.units.map(unit => (
            <UnitSection
              key={unit.id}
              unit={unit}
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
  const isDark = useColorMode() === 'dark';
  const hasWords = daily.words.length > 0;

  return (
    <View className="rounded-3xl border-2 border-teal-200 bg-teal-50/70 p-5 dark:border-teal-500/30 dark:bg-teal-950/30">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <View className="flex-row items-center gap-2">
            <TargetIcon width={18} height={18} color={isDark ? '#2DD4BF' : '#0D9488'} />
            <Text className="font-nunito text-lg font-black text-mascot-navy dark:text-white">
              {translate('pronunciation.daily_title')}
            </Text>
          </View>
          <Text className="mt-1 font-inter text-xs/5 font-medium text-slate-600 dark:text-slate-300">
            {translate('pronunciation.daily_subtitle')}
          </Text>
        </View>

        <View className="rounded-full bg-white px-3 py-1 dark:bg-[#131D31]">
          <Text className="font-nunito text-xs font-black text-teal-700 dark:text-teal-300">
            {translate('pronunciation.daily_progress', {
              done: daily.doneCount,
              total: daily.totalCount,
            })}
          </Text>
        </View>
      </View>

      {hasWords
        ? (
            <View className="mt-3.5 gap-2">
              {daily.words.map((item) => {
                return (
                  <Pressable
                    key={item.text}
                    accessibilityRole="button"
                    onPress={onStartDaily}
                    className="min-h-[48px] flex-row items-center justify-between gap-2 rounded-2xl bg-white/95 px-3.5 py-2.5 active:bg-white dark:bg-[#131D31]"
                  >
                    <View className="flex-1 flex-row items-center gap-2.5">
                      <CheckCircleIcon
                        width={17}
                        height={17}
                        color={item.doneToday ? '#10B981' : isDark ? '#475569' : '#CBD5E1'}
                      />
                      <View className="flex-1">
                        <View className="flex-row items-center gap-2">
                          <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                            {item.text}
                          </Text>
                          {Boolean(item.ipa) && (
                            <Text className="font-inter text-xs font-semibold text-teal-700 dark:text-teal-300">
                              {item.ipa}
                            </Text>
                          )}
                        </View>
                        <Text className="font-inter text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {item.reason}
                        </Text>
                      </View>
                    </View>

                    {item.bestScore !== null && (
                      <Text className="font-nunito text-xs font-black text-slate-600 dark:text-slate-300">
                        {`${item.bestScore}%`}
                      </Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )
        : (
            <Text className="mt-3 font-inter text-xs font-medium text-slate-600 dark:text-slate-300">
              {translate('pronunciation.daily_empty')}
            </Text>
          )}

      {daily.weakPhonemes.length > 0 && (
        <View className="mt-4">
          <Text className="mb-2 font-inter text-[11px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
            {translate('pronunciation.weak_phonemes_title')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {daily.weakPhonemes.map(wp => (
              <Pressable
                key={wp.phoneme}
                accessibilityRole="button"
                disabled={!wp.suggestedLessonId}
                onPress={() => {
                  if (wp.suggestedLessonId)
                    onOpenLesson(wp.suggestedLessonId);
                }}
                className="min-h-[38px] flex-row items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 active:bg-rose-50 dark:border-rose-500/40 dark:bg-[#131D31]"
              >
                <Text className="font-nunito text-sm font-black text-rose-700 dark:text-rose-300">
                  {`/${wp.phoneme}/`}
                </Text>
                <Text className="font-inter text-xs font-bold text-slate-600 dark:text-slate-300">
                  {`${wp.avgScore}%`}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {hasWords && (
        <Pressable
          accessibilityRole="button"
          onPress={onStartDaily}
          className="mt-4 min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-teal-800 bg-teal-600 px-5 py-3 active:translate-y-[2px] dark:border-teal-600 dark:bg-[#2DD4BF]"
        >
          <MicIcon width={18} height={18} color={isDark ? '#0B2B27' : '#FFFFFF'} />
          <Text className={`font-nunito text-base font-black ${isDark ? 'text-[#0B2B27]' : 'text-white'}`}>
            {daily.doneCount >= daily.totalCount
              ? translate('pronunciation.daily_done_all')
              : translate('pronunciation.daily_cta')}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

function UnitSection({
  unit,
  onSelectLesson,
}: {
  unit: UnitDto;
  onSelectLesson: (id: number) => void;
}) {
  const doneCount = unit.lessons.filter(l => l.passed).length;

  return (
    <View>
      <View className="mb-2 flex-row items-center justify-between gap-2 px-1">
        <View className="flex-1">
          <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
            {`${unit.sortOrder}. ${unit.title}`}
          </Text>
          <Text className="font-inter text-xs/4 text-slate-500 dark:text-slate-400">
            {unit.description}
          </Text>
        </View>
        <View className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
          <Text className="font-inter text-xs font-bold text-slate-700 dark:text-slate-300">
            {`${doneCount}/${unit.lessons.length}`}
          </Text>
        </View>
      </View>

      <View className="gap-2.5">
        {unit.lessons.map(lesson => (
          <LessonRow key={lesson.id} lesson={lesson} onPress={() => onSelectLesson(lesson.id)} />
        ))}
      </View>
    </View>
  );
}

function LessonRow({ lesson, onPress }: { lesson: LessonSummaryDto; onPress: () => void }) {
  const isDark = useColorMode() === 'dark';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[64px] flex-row items-center justify-between gap-3 rounded-2xl border-2 border-b-4 border-slate-200 bg-white px-4 py-3 active:translate-y-px dark:border-[#24324B] dark:bg-[#131D31]"
    >
      <View className="flex-1">
        <View className="flex-row flex-wrap items-center gap-1.5">
          {lesson.targetPhonemes.slice(0, 3).map(ph => (
            <View
              key={ph}
              className="rounded-lg bg-teal-50 px-2 py-0.5 dark:bg-teal-500/20"
            >
              <Text className="font-nunito text-xs font-black text-teal-800 dark:text-teal-200">
                {`/${ph}/`}
              </Text>
            </View>
          ))}
          {lesson.passed && (
            <View className="flex-row items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 dark:bg-emerald-500/20">
              <CheckCircleIcon width={12} height={12} color={isDark ? '#34D399' : '#059669'} />
              <Text className="font-inter text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                {translate('pronunciation.passed_badge')}
              </Text>
            </View>
          )}
        </View>

        <Text className="mt-1 font-nunito text-base font-black text-mascot-navy dark:text-white">
          {lesson.title}
        </Text>
        <Text className="font-inter text-xs font-medium text-slate-500 dark:text-slate-400">
          {`${lesson.completedItems}/${lesson.totalItems}${lesson.bestScore !== null ? ` · ${lesson.bestScore}%` : ''}`}
        </Text>
      </View>

      <ChevronRightIcon width={20} height={20} color={isDark ? '#94A3B8' : '#64748B'} />
    </Pressable>
  );
}
