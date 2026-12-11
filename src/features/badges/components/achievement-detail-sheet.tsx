import type { BottomSheetBackdropProps, BottomSheetModal } from '@gorhom/bottom-sheet';
import type { BadgeItem, BadgeSeries } from '../types';
import { BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { Image as ExpoImage } from 'expo-image';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, useSurface } from '@/components/ui';
import { AppBottomSheetModal } from '@/components/ui/app-bottom-sheet-modal';
import { CloseIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';
import { amount, ctaOf, noteOf, seriesTitle, unitOf } from '../copy';
import {
  formatEarnedDate,
  isRecording,
  metricRoute,
  milestonePosition,
  seriesOf,
  shownProgress,
} from '../model';
import { BadgeImage, ProgressBar } from './badge-image';
import { frameLabel, RewardChips } from './reward-chips';

type Props = {
  item: BadgeItem | null;
  seriesList: BadgeSeries[];
  stale: boolean;
  onClose: () => void;
  onNavigate: (route: '/study/quiz-setup' | '/collections' | '/pronunciation') => void;
};

/** Second layer: full status, the metric's rule note and at most one action (§6). */
export function AchievementDetailSheet({ item, seriesList, stale, onClose, onNavigate }: Props) {
  const ref = React.useRef<BottomSheetModal>(null);
  const surface = useSurface();
  const insets = useSafeAreaInsets();

  React.useEffect(() => {
    if (item) ref.current?.present();
    else ref.current?.dismiss();
  }, [item]);

  const renderBackdrop = React.useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <AppBottomSheetModal
      ref={ref}
      onDismiss={onClose}
      topInset={insets.top}
      enableDynamicSizing
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ backgroundColor: '#CBD5E1', width: 40, height: 5 }}
      backgroundStyle={{
        backgroundColor: surface.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
      }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24 + insets.bottom }}
      >
        {item && (
          <SheetBody
            item={item}
            seriesList={seriesList}
            stale={stale}
            onClose={() => ref.current?.dismiss()}
            onNavigate={onNavigate}
          />
        )}
      </BottomSheetScrollView>
    </AppBottomSheetModal>
  );
}

/** PD-BDG-14: what this badge pays, or paid. A badge earned before rewards existed says so instead of showing nothing. */
function RewardBox({ item }: { item: BadgeItem }) {
  const { reward } = item;
  if (item.reward === undefined || (!reward && !item.earned)) return null;
  if (!reward) {
    return (
      <Text className="mb-4 text-center font-inter text-sm text-muted-foreground">
        {translate('badges.reward.legacy')}
      </Text>
    );
  }
  const frame = reward.item;
  return (
    <View className="mb-4 w-full rounded-2xl border border-line bg-neutral-50 p-3.5 dark:border-neutral-700 dark:bg-neutral-800">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text className="font-nunito text-sm font-extrabold text-neutral-600 dark:text-neutral-300">
          {translate(item.earned ? 'badges.reward.title_earned' : 'badges.reward.title_locked')}
        </Text>
        <RewardChips reward={reward} size="md" />
      </View>
      {frame && (
        <View className="mt-3 flex-row items-center gap-3">
          {frame.previewUrl ? (
            <ExpoImage
              source={{ uri: frame.previewUrl }}
              contentFit="contain"
              cachePolicy="memory-disk"
              style={{ width: 56, height: 56, borderRadius: 12 }}
            />
          ) : (
            <View className="size-14 rounded-xl border border-purple-200 bg-purple-50" />
          )}
          <View className="flex-1">
            <Text className="font-nunito text-[15px] font-extrabold text-mascot-navy dark:text-white">
              {frame.name}
            </Text>
            <Text className="font-inter text-sm text-neutral-500 dark:text-neutral-300">
              {frame.granted === null
                ? frameLabel(frame)
                : translate(
                    frame.granted ? 'badges.reward.in_inventory' : 'badges.reward.already_owned',
                  )}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

function SheetBody({
  item,
  seriesList,
  stale,
  onClose,
  onNavigate,
}: Omit<Props, 'item' | 'onClose'> & { item: BadgeItem; onClose: () => void }) {
  const surface = useSurface();
  const recording = isRecording(item);
  const route = !item.earned && !recording ? metricRoute(item.metric) : null;
  const cta = route ? ctaOf(item.metric) : null;
  const series = seriesOf(seriesList, item);
  const position = milestonePosition(seriesList, item);
  const next = series?.items.find(candidate => !candidate.earned && !isRecording(candidate));
  const note = noteOf(item.metric);

  return (
    <View className="items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('badges.sheet.close')}
        onPress={onClose}
        hitSlop={8}
        className="absolute top-0 right-0 z-10 size-9 items-center justify-center rounded-full border border-line bg-neutral-100 active:opacity-70 dark:border-neutral-700 dark:bg-neutral-800"
      >
        <CloseIcon width={18} height={18} color={surface.textMuted} />
      </Pressable>

      <View className="my-3">
        <BadgeImage item={item} size={112} next={next?.id === item.id} />
      </View>
      <Text
        accessibilityRole="header"
        className="text-center font-nunito text-2xl font-extrabold text-foreground"
      >
        {item.name}
      </Text>
      <Text className="my-1 text-center text-sm font-bold text-muted-foreground">
        {item.earned
          ? translate('badges.sheet.earned_on', { date: formatEarnedDate(item.earnedAt) })
          : translate('badges.status.locked')}
        {' · '}
        {translate('badges.hero.position', { ...position, series: seriesTitle(item.metric) })}
      </Text>
      {series && (
        <View className="mb-2 flex-row flex-wrap justify-center gap-2">
          {series.items.map(milestone => (
            <View
              key={milestone.id}
              className={
                'rounded-full border px-2 py-1 ' +
                (milestone.id === item.id
                  ? 'border-brand-edge bg-surface'
                  : 'border-line bg-background')
              }
            >
              <Text className="text-sm text-foreground">
                {milestone.earned ? '✓ ' : ''}
                {milestone.threshold}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Text className="mb-4 text-center text-base text-foreground">{item.description}</Text>

      {recording && (
        <View className="mb-4 w-full items-center rounded-2xl border-2 border-b-4 border-reward-border bg-reward-surface p-4">
          <Text className="font-inter text-[15px] font-semibold text-on-reward-surface">
            {translate('badges.sheet.eligible')}
          </Text>
          {!stale && (
            <View className="mt-1 flex-row items-center gap-1.5">
              <ActivityIndicator size="small" color={surface.isDark ? '#F5BF4F' : '#B45309'} />
              <Text className="font-inter text-[14px] text-muted-foreground">
                {translate('badges.recording')}
              </Text>
            </View>
          )}
        </View>
      )}

      {!item.earned && !recording && item.threshold > 1 && (
        <View className="mb-4 w-full rounded-2xl border-2 border-b-4 border-line bg-white p-4 dark:border-neutral-700 dark:bg-neutral-900">
          <View className="mb-2 flex-row flex-wrap items-center justify-between gap-1">
            <Text className="font-inter text-sm font-bold text-neutral-600 dark:text-neutral-300">
              {translate('badges.sheet.progress')}
            </Text>
            <Text className="font-nunito text-[14px] font-extrabold text-mascot-navy tabular-nums dark:text-white">{`${shownProgress(item)} / ${amount(item.threshold, item.metric)}`}</Text>
          </View>
          <ProgressBar percent={(shownProgress(item) / item.threshold) * 100} className="h-3" />
          <Text className="mt-2 font-inter text-sm text-neutral-500 dark:text-neutral-300">
            {item.currentValue === 0
              ? translate('badges.sheet.not_started')
              : translate('badges.sheet.remaining', {
                  remaining: item.threshold - item.currentValue,
                  unit: unitOf(item.metric),
                })}
          </Text>
        </View>
      )}

      <RewardBox item={item} />

      {note && (
        <View className="mb-4 w-full rounded-2xl bg-neutral-100 px-3 py-2.5 dark:bg-neutral-800">
          <Text className="font-inter text-[14px]/5 text-neutral-600 dark:text-neutral-300">
            {note}
          </Text>
        </View>
      )}

      {route && cta && (
        <Pressable
          accessibilityRole="link"
          onPress={() => {
            onClose();
            onNavigate(route);
          }}
          className="w-full items-center justify-center rounded-2xl border-b-4 border-brand-edge bg-brand py-3.5 active:translate-y-[2px] active:bg-brand-pressed"
        >
          <Text className="font-nunito text-[15px] font-extrabold tracking-wider text-on-brand uppercase">
            {cta}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
