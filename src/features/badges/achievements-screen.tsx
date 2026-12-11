import type { Href } from 'expo-router';
import type { BadgeItem, BadgeSeries } from './types';
import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import {
  AppState,
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { Button, FocusAwareStatusBar, SafeAreaView, ScreenHeader, Text } from '@/components/ui';
import { Snapy } from '@/components/ui/snapy';
import { translate } from '@/lib/i18n';
import { markBadgesSeen, syncBadges, useBadges } from './api';
import { AchievementDetailSheet } from './components/achievement-detail-sheet';
import { BadgeImage, ProgressBar } from './components/badge-image';
import { NewMedal } from './components/new-medal';
import { StatusBanner } from './components/status-banner';
import { amount, ctaOf, seriesTitle, slotLabel, unitOf } from './copy';
import {
  buildSeries,
  isRecording,
  metricRoute,
  nearestGoal,
  screenState,
  shownProgress,
  unseenIds,
} from './model';
import { useBadgeSessionStore } from './use-badge-session-store';

/** How long the entry sync may take before the cached view is used for the first NEW snapshot (UI-BDG-03). */
const ENTRY_SYNC_TIMEOUT_MS = 3000;

function parseIds(raw: string | string[] | undefined): number[] {
  const value = Array.isArray(raw) ? raw.join(',') : raw;
  return (value ?? '')
    .split(',')
    .map(Number)
    .filter(id => Number.isInteger(id) && id > 0);
}

/** MH-GAME-03 (achievements_ui.md). Opened from Profile or from the unlock modal with `?highlight=`. */
export function AchievementsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ highlight?: string; open?: string }>();
  const query = useBadges();
  const { data } = query;
  const [entrySettled, setEntrySettled] = React.useState(false);
  const [focused, setFocused] = React.useState(false);
  const [introducedIds, setIntroducedIds] = React.useState<number[]>([]);
  const [highlightIds, setHighlightIds] = React.useState<number[]>(() =>
    parseIds(params.highlight),
  );
  const [selected, setSelected] = React.useState<BadgeItem | null>(null);
  const [refreshing, setRefreshing] = React.useState(false);
  const introducedRef = React.useRef<number[]>([]);
  const postedRef = React.useRef<Set<number>>(new Set());

  /** Marks exactly the badges this visit presented; anything synced later stays unseen (UI-BDG-03). */
  const flushIntroduced = React.useCallback(() => {
    const ids = introducedRef.current.filter(id => !postedRef.current.has(id));
    ids.forEach(id => postedRef.current.add(id));
    if (ids.length > 0) void markBadgesSeen(queryClient, ids);
  }, [queryClient]);

  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      setFocused(true);
      setEntrySettled(false);
      const timeout = setTimeout(() => active && setEntrySettled(true), ENTRY_SYNC_TIMEOUT_MS);
      void syncBadges(queryClient).then(() => active && setEntrySettled(true));
      const subscription = AppState.addEventListener('change', state => {
        if (state === 'background') flushIntroduced();
        else if (state === 'active') void syncBadges(queryClient);
      });
      return () => {
        active = false;
        clearTimeout(timeout);
        subscription.remove();
        flushIntroduced();
        // The recognition marks belong to this visit only; the next focus starts in NORMAL.
        introducedRef.current = [];
        setIntroducedIds([]);
        setHighlightIds([]);
        setFocused(false);
      };
    }, [queryClient, flushIntroduced]),
  );

  // Snapshot: once the entry sync settles, every unseen badge rendered by the NEW state joins `introducedIds`.
  React.useEffect(() => {
    if (!focused || !entrySettled || !data) return;
    const fresh = unseenIds(data).filter(id => !introducedRef.current.includes(id));
    if (fresh.length === 0) return;
    introducedRef.current = [...introducedRef.current, ...fresh];
    setIntroducedIds(introducedRef.current);
    useBadgeSessionStore.getState().markShown(fresh);
  }, [focused, entrySettled, data]);

  // A medal tapped on Profile opens its sheet once the catalog is here (achievements_ui.md §11, P2).
  const openedRef = React.useRef(false);
  React.useEffect(() => {
    if (openedRef.current || !params.open || !data) return;
    openedRef.current = true;
    const item = data.badges.find(b => String(b.id) === params.open);
    if (item) setSelected(item);
  }, [params.open, data]);

  const onRefresh = async () => {
    setRefreshing(true);
    const view = await syncBadges(queryClient);
    if (!view) await query.refetch();
    setRefreshing(false);
  };

  const navigate = (route: '/study/quiz-setup' | '/collections' | '/pronunciation') =>
    router.push(route as Href);
  const seriesList = data ? buildSeries(data) : [];
  const ordered = seriesList.flatMap(s => s.items);
  const newIds = [...introducedIds, ...highlightIds].filter(id =>
    ordered.some(i => i.id === id && i.earned),
  );
  const stale = query.isError && !!data;
  const state = data ? screenState(data, { stale, newIds }) : 'NORMAL';
  const goal = nearestGoal(seriesList);

  return (
    <SafeAreaView className="flex-1 bg-[#F7F8FA] dark:bg-neutral-950" edges={['top']}>
      <FocusAwareStatusBar />
      <ScreenHeader title={translate('badges.title')} onBack={() => router.back()} />
      <ScrollView
        contentContainerClassName="px-[18px] pt-5 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor="#58CC02"
          />
        }
      >
        {!data && query.isPending && <Skeleton />}
        {!data && query.isError && (
          <Notice
            title={translate('badges.error_title')}
            body={translate('badges.error_body')}
            onRetry={() => void onRefresh()}
          />
        )}
        {data && data.badges.length === 0 && (
          <Notice body={translate('badges.empty_catalog')} onRetry={() => void onRefresh()} />
        )}
        {data && data.badges.length > 0 && (
          <>
            {stale && <StatusBanner tone="stale" />}
            {state === 'RECORDING' && <StatusBanner tone="recording" />}
            <Summary
              earned={data.earnedCount}
              total={data.totalCount}
              rewards={data.rewardTotals}
            />
            {state === 'NEW' && (
              <View className="mb-4 gap-2 rounded-2xl border border-reward-border bg-reward-surface p-4">
                <Text className="font-bold text-on-reward-surface">
                  {translate('badges.modal.pill')}
                </Text>
                {ordered
                  .filter(item => newIds.includes(item.id))
                  .map(item => (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      onPress={() => setSelected(item)}
                      className="min-h-11 justify-center"
                    >
                      <Text className="font-bold text-on-reward-surface">{item.name}</Text>
                    </Pressable>
                  ))}
              </View>
            )}
            {state === 'COMPLETE' && (
              <Text className="mb-4 font-bold text-foreground">
                {translate('badges.shelf.collection_done')}
              </Text>
            )}
            {goal && <Goal item={goal} first={state === 'EMPTY'} onNavigate={navigate} />}
            {seriesList.map(series => (
              <Shelf
                key={series.metric}
                series={series}
                seriesList={seriesList}
                newIds={newIds}
                stale={stale}
                onSelect={setSelected}
              />
            ))}
          </>
        )}
      </ScrollView>
      <AchievementDetailSheet
        item={data?.badges.find(item => item.id === selected?.id) ?? selected}
        seriesList={seriesList}
        stale={stale}
        onClose={() => setSelected(null)}
        onNavigate={navigate}
      />
    </SafeAreaView>
  );
}

type SummaryProps = { earned: number; total: number; rewards?: { coin: number; xp: number } };

function Summary({ earned, total, rewards }: SummaryProps) {
  return (
    <View className="mb-4 gap-2">
      <Text
        accessibilityRole="header"
        className="font-nunito text-2xl font-extrabold text-foreground"
      >
        {translate('badges.summary.count', { earned, total })}
      </Text>
      <ProgressBar percent={total ? (earned / total) * 100 : 0} className="h-2" />
      {rewards && (
        <Text className="text-sm text-muted-foreground">
          {[
            translate('badges.summary.rewards'),
            translate('badges.reward.coin', { count: rewards.coin }),
            '·',
            translate('badges.reward.xp', { count: rewards.xp }),
          ].join(' ')}
        </Text>
      )}
    </View>
  );
}

function Goal({
  item,
  first,
  onNavigate,
}: {
  item: BadgeItem;
  first: boolean;
  onNavigate: (route: NonNullable<ReturnType<typeof metricRoute>>) => void;
}) {
  const route = metricRoute(item.metric);
  const cta = ctaOf(item.metric);
  return (
    <View className="mb-5 gap-2 rounded-2xl border border-line bg-surface p-4">
      <Text className="text-sm font-bold text-muted-foreground">
        {translate(first ? 'badges.shelf.first_goal' : 'badges.shelf.goal')}
      </Text>
      <Text className="font-nunito text-xl font-extrabold text-foreground">{item.name}</Text>
      <Text className="text-sm text-muted-foreground">
        {translate('badges.sheet.remaining', {
          remaining: item.threshold - item.currentValue,
          unit: unitOf(item.metric),
        })}
        {' · '}
        {shownProgress(item)} / {item.threshold}
      </Text>
      <ProgressBar percent={(100 * shownProgress(item)) / item.threshold} className="h-2" />
      {route && cta && (
        <Button size="sm" textClassName="text-sm" label={cta} onPress={() => onNavigate(route)} />
      )}
    </View>
  );
}

function Shelf({
  series,
  seriesList,
  newIds,
  stale,
  onSelect,
}: {
  series: BadgeSeries;
  seriesList: BadgeSeries[];
  newIds: number[];
  stale: boolean;
  onSelect: (item: BadgeItem) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const available = width / fontScale;
  const column = available >= 325 ? 'w-1/3' : available >= 235 ? 'w-1/2' : 'w-full';
  const earned = series.items.filter(item => item.earned).length;
  const next = series.items.find(item => !item.earned && !isRecording(item));
  return (
    <View className="mb-4 rounded-2xl border border-line bg-surface p-3">
      <View className="mb-2 flex-row flex-wrap items-center justify-between gap-1">
        <Text
          accessibilityRole="header"
          className="font-nunito text-lg font-extrabold text-foreground"
        >
          {seriesTitle(series.metric)}
        </Text>
        <Text className="text-sm font-semibold text-muted-foreground">
          {translate(
            earned === series.items.length
              ? 'badges.shelf.series_done'
              : 'badges.shelf.series_count',
            { earned, total: series.items.length },
          )}
        </Text>
      </View>
      <View className="flex-row flex-wrap">
        {series.items.map(item => {
          const isNew = newIds.includes(item.id);
          const isNext = item.id === next?.id;
          let caption = amount(item.threshold, item.metric);
          if (item.earned) caption = '✓ ' + caption;
          else if (isRecording(item))
            caption = translate(stale ? 'badges.eligible' : 'badges.recording');
          else if (isNext)
            caption = item.currentValue
              ? shownProgress(item) + ' / ' + caption
              : translate('badges.shelf.next');
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={slotLabel(item, seriesList)}
              onPress={() => onSelect(item)}
              className={column + ' items-center gap-1 px-1 py-2 active:opacity-70'}
            >
              <NewMedal isNew={isNew} size={68}>
                <BadgeImage item={item} size={68} next={isNext} />
              </NewMedal>
              <Text className="text-center font-nunito text-sm font-bold text-foreground">
                {item.name}
              </Text>
              <Text className="text-center text-sm text-muted-foreground">{caption}</Text>
              {isNew && (
                <Text className="text-center text-sm font-bold text-on-reward-surface">
                  {translate('badges.new_pill')}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Skeleton() {
  return (
    <View accessibilityLabel={translate('badges.title')} className="gap-4">
      <View className="h-28 rounded-[28px] bg-neutral-200 dark:bg-neutral-800" />
      <View className="h-10 rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
      <View className="flex-row flex-wrap justify-between gap-y-4">
        {[0, 1, 2, 3].map(i => (
          <View key={i} className="h-32 w-full rounded-3xl bg-neutral-200 dark:bg-neutral-800" />
        ))}
      </View>
    </View>
  );
}

function Notice({ title, body, onRetry }: { title?: string; body: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-2 rounded-3xl border-[1.5px] border-b-4 border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <Snapy pose="suy_nghi" animation="none" className="h-[78px] w-[60px]" />
      {title && (
        <Text className="text-center font-nunito text-[18px] font-extrabold text-mascot-navy dark:text-white">
          {title}
        </Text>
      )}
      <Text className="text-center font-inter text-[15px] text-neutral-500 dark:text-neutral-300">
        {body}
      </Text>
      <Button
        variant="primary"
        label={translate('badges.retry')}
        textClassName="font-nunito"
        onPress={onRetry}
      />
    </View>
  );
}
