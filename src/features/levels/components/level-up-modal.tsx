import type { LevelRewardItem, LevelUp } from '../types';
import LottieView from 'lottie-react-native';
import * as React from 'react';
import { Image, Modal, View } from 'react-native';
import { AvatarFrame, Coin3D, XPOrb3D } from '@/components/snapvocab';
import { Button, Text, useSurface } from '@/components/ui';
import { ArrowRightIcon } from '@/components/ui/icons';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { useReduceMotion } from '@/features/badges/use-reduce-motion';
import { translate } from '@/lib/i18n';
import { levelTitle } from '../copy';

type Props = {
  /** Every level-up presented at once, lowest first; the highest one is the headline. */
  levelUps: LevelUp[];
  onClose: () => void;
  onViewRoadmap: () => void;
};

type ItemLine = { item: LevelRewardItem; granted: boolean; fallbackCoin: number };

/** What the level-ups paid: their Coin together, then each item (or the Coin paid instead of it). */
export function summarize(levelUps: LevelUp[]) {
  const coin = levelUps.reduce((sum, l) => sum + l.rewardCoin, 0);
  const items: ItemLine[] = levelUps
    .filter(l => l.rewardItem)
    .map(l => ({ item: l.rewardItem!, granted: l.itemGranted > 0, fallbackCoin: l.fallbackCoin }));
  return { coin, items };
}

/**
 * Level-up celebration: the XP badge, "Cấp 9 → Cấp 10", the new title, then what it paid. The card stands still (the
 * modal only fades) and nothing vibrates; the confetti plays once behind it.
 */
export function LevelUpModal({ levelUps, onClose, onViewRoadmap }: Props) {
  const surface = useSurface();
  const reduce = useReduceMotion();
  const user = useAuthStore(s => s.user);

  const first = levelUps[0];
  const top = levelUps[levelUps.length - 1];
  if (!first || !top)
    return null;
  const { coin, items } = summarize(levelUps);
  const title = levelTitle(top);
  const from = first.levelNumber - 1;
  const announce = translate('levels.modal.a11y', { level: top.levelNumber, title });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 items-center justify-center bg-black/60 p-5">
        <View
          accessibilityViewIsModal
          accessibilityLiveRegion="polite"
          accessibilityLabel={announce}
          style={{ backgroundColor: surface.surface, borderColor: surface.border }}
          className="w-full max-w-[350px] items-center rounded-[32px] border-2 border-b-[6px] px-5 pt-6 pb-3"
          testID="level-up-modal"
        >
          {!reduce && (
            <View pointerEvents="none" className="absolute inset-x-0 -top-10 items-center">
              <LottieView autoPlay loop={false} style={{ width: 300, height: 300 }} source={require('@/assets/animations/confetti.json')} />
            </View>
          )}

          <View className="rounded-full border border-info-200 bg-info-50 px-3 py-1 dark:border-info-700/50 dark:bg-info-700/20">
            <Text className="font-nunito text-[13px] font-black tracking-wide text-info-700 uppercase dark:text-info-300">
              {levelUps.length > 1
                ? translate('levels.modal.pill_many', { count: levelUps.length })
                : translate('levels.modal.pill')}
            </Text>
          </View>

          <XPOrb3D size={88} style={{ marginTop: 16 }} />

          {/* From → to, so the number is never painted on top of the badge. */}
          <View className="mt-4 flex-row items-center gap-2" testID="level-up-transition">
            {from >= 1 && (
              <>
                <View className="rounded-full border border-line px-2.5 py-0.5">
                  <Text className="font-nunito text-[13px] font-extrabold" style={{ color: surface.textMuted }}>
                    {translate('levels.chip', { level: from })}
                  </Text>
                </View>
                <ArrowRightIcon width={16} height={16} color={surface.textMuted} />
              </>
            )}
            <View className="rounded-full bg-info-600 px-2.5 py-0.5">
              <Text className="font-nunito text-[13px] font-black text-white">
                {translate('levels.chip', { level: top.levelNumber })}
              </Text>
            </View>
          </View>

          <Text className="mt-2 text-center font-nunito text-[28px]/9 font-black" style={{ color: surface.text }}>
            {translate('levels.modal.title', { level: top.levelNumber })}
          </Text>
          <Text className="text-center font-inter text-[15px] font-semibold" style={{ color: surface.textMuted }}>
            {title}
          </Text>

          {(coin > 0 || items.length > 0) && (
            <View className="mt-4 w-full gap-2.5 rounded-2xl border border-reward-200 bg-reward-50 p-3.5 dark:border-reward-500/40 dark:bg-reward-500/15">
              <Text className="font-nunito text-[12px] font-black tracking-wide text-reward-700 uppercase dark:text-reward-300">
                {translate('levels.modal.rewards')}
              </Text>
              {coin > 0 && (
                <View className="flex-row items-center gap-2.5">
                  <View className="size-11 items-center justify-center">
                    <Coin3D size={30} />
                  </View>
                  <Text className="font-nunito text-[17px] font-black text-reward-700 dark:text-reward-300">
                    {translate('levels.reward.coin', { count: coin })}
                  </Text>
                </View>
              )}
              {items.map(line => (
                <View key={line.item.code} className="flex-row items-center gap-2.5">
                  <View className="size-11 items-center justify-center">
                    <ItemPreview item={line.item} avatarUri={user?.avatarUrl} initials={(user?.firstName ?? user?.email ?? 'U')[0].toUpperCase()} />
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={2} className="font-nunito text-[15px] font-extrabold" style={{ color: surface.text }}>
                      {line.item.name}
                    </Text>
                    {!line.granted && (
                      <Text className="font-inter text-[12px]" style={{ color: surface.textMuted }}>
                        {line.fallbackCoin > 0
                          ? translate('levels.reward.owned_fallback', { count: line.fallbackCoin })
                          : translate('levels.reward.owned')}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}

          <View className="mt-4 w-full gap-1">
            <Button variant="primary" label={translate('levels.modal.view')} textClassName="font-nunito" onPress={onViewRoadmap} testID="level-up-view" />
            <Button variant="ghost" label={translate('levels.modal.continue')} textClassName="font-nunito" onPress={onClose} testID="level-up-close" />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ItemPreview({ item, avatarUri, initials }: { item: LevelRewardItem; avatarUri?: string | null; initials: string }) {
  if (item.type === 'AVATAR_FRAME' && item.imageUrl)
    return <AvatarFrame frameUrl={item.imageUrl} avatarUri={avatarUri ?? undefined} initials={initials} size={44} />;
  if (item.imageUrl)
    return <Image source={{ uri: item.imageUrl }} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityIgnoresInvertColors />;
  return <View className="size-9 rounded-xl bg-reward-100 dark:bg-reward-500/30" />;
}
