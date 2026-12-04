import type { GrantedNotice } from '../model';
import type { DailyMission } from '../types';
import type { TxKeyPath } from '@/lib/i18n';
import * as React from 'react';
import { ActivityIndicator, Pressable, useWindowDimensions, View } from 'react-native';
import { Text } from '@/components/ui';
import { RewardIcon } from '@/components/ui/rewards';
import { translate } from '@/lib/i18n';
import { formatGrantedMessage } from '../model';
import { MissionIcon } from './mission-icon';

type MissionCardProps = {
  mission: DailyMission;
  ended: boolean;
  compact: boolean;
  actionTx?: TxKeyPath;
  onAction?: () => void;
  onClaim: () => void;
  claiming: boolean;
  claimDisabled: boolean;
  claimErrorTx?: TxKeyPath;
  justClaimed?: GrantedNotice;
};

export function MissionRewards({ coin, xp }: { coin: number; xp: number }) {
  return (
    <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1">
      {coin > 0 && (
        <View className="flex-row items-center gap-1">
          <RewardIcon type="coin" size={15} />
          <Text className="font-nunito text-xs font-extrabold text-mascot-navy dark:text-white">{`${coin} Coin`}</Text>
        </View>
      )}
      {xp > 0 && (
        <View className="flex-row items-center gap-1">
          <RewardIcon type="xp" size={15} />
          <Text className="font-nunito text-xs font-extrabold text-mascot-navy dark:text-white">{`${xp} XP`}</Text>
        </View>
      )}
    </View>
  );
}

const units: Partial<Record<DailyMission['category'], TxKeyPath>> = {
  SCAN: 'missions.units.words',
  VOCABULARY: 'missions.units.words',
  QUIZ: 'missions.units.quizzes',
  SRS: 'missions.units.cards',
  FLASHCARD: 'missions.units.cards',
};

export function MissionCard({ mission, ended, compact, actionTx, onAction, onClaim, claiming, claimDisabled, claimErrorTx, justClaimed }: MissionCardProps) {
  const { fontScale } = useWindowDimensions();
  const stackClaim = compact || fontScale > 1.2;
  const claimed = mission.status === 'CLAIMED' || !!justClaimed;
  const ready = !claimed && mission.status === 'COMPLETED' && !ended;
  const active = !claimed && mission.status === 'IN_PROGRESS';
  const target = Math.max(1, mission.targetValue);
  const progress = Math.max(0, Math.min(mission.currentProgress, target));
  const unit = units[mission.category];
  const counter = `${progress}/${target}${unit ? ` ${translate(unit)}` : ''}`;
  const status = claimed ? `${progress}/${target} · ${translate('missions.claimed')}`
    : ended ? translate(active ? 'missions.closed' : 'missions.expired_badge') : translate('missions.ready_to_claim');
  const receipt = justClaimed ? formatGrantedMessage(justClaimed) : null;
  const claimButton = ready && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${translate('missions.claim_a11y')} — ${mission.name}`}
      accessibilityState={{ busy: claiming, disabled: claimDisabled }}
      disabled={claimDisabled}
      onPress={onClaim}
      className={`min-h-11 flex-row items-center justify-center gap-2 rounded-xl px-3 ${claiming ? 'bg-neutral-200' : 'bg-brand active:opacity-80'}`}
    >
      {claiming && <ActivityIndicator size="small" color="#1D3547" />}
      <Text tx={claiming ? 'missions.claiming' : 'missions.claim'} className="font-nunito text-sm font-black text-[#15240A] dark:text-[#15240A]" />
    </Pressable>
  );
  return (
    <View testID={`mission-card-${mission.id}`} className="flex-row items-center gap-3 rounded-2xl bg-surface p-3">
      <MissionIcon category={mission.category} size={compact ? 28 : 32} />
      <View className="flex-1 gap-1.5">
        <Text className="font-nunito text-base/5 font-black text-mascot-navy dark:text-white">{mission.name}</Text>
        {active && (
          <>
            <View className="flex-row flex-wrap items-start justify-between gap-x-2">
              <Text className="min-w-[105px] flex-1 font-inter text-xs text-neutral-700 dark:text-neutral-200">{mission.description}</Text>
              <Text className="font-nunito text-xs font-black text-mascot-navy dark:text-white">{counter}</Text>
            </View>
            {mission.triggerEvent === 'TOPIC_ITEM_CREATED' && (
              <Text tx="missions.add_word_hint" className="font-inter text-xs text-neutral-600 dark:text-neutral-300" />
            )}
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={mission.name}
              accessibilityValue={{ min: 0, max: target, now: progress }}
              className="h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
            >
              <View style={{ width: `${100 * progress / target}%` }} className="h-full rounded-full bg-primary-500" />
            </View>
          </>
        )}
        {(!active || ended) && (
          <View className="self-start rounded-full bg-primary-100 px-2 py-0.5 dark:bg-[#28402A]">
            <Text className="font-nunito text-xs font-extrabold text-primary-900 dark:text-primary-200">{status}</Text>
          </View>
        )}
        <View className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <MissionRewards coin={justClaimed?.coin ?? mission.reward.coin} xp={justClaimed?.xp ?? mission.reward.xp} />
          {stackClaim && claimButton}
          {active && !ended && actionTx && onAction && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${translate(actionTx)} — ${mission.name}`}
              onPress={onAction}
              className="min-h-11 justify-center rounded-xl bg-primary-100 px-3 active:opacity-75 dark:bg-[#28402A]"
            >
              <Text tx={actionTx} className="font-nunito text-sm font-black text-primary-900 dark:text-primary-200" />
            </Pressable>
          )}
        </View>
        {!!mission.reward.itemCode && !receipt && (
          <Text className="font-inter text-xs text-neutral-600 dark:text-neutral-300">{translate('missions.item', { item: mission.reward.itemName ?? mission.reward.itemCode })}</Text>
        )}
        {receipt && <Text accessibilityRole="alert" className="font-nunito text-xs font-bold text-primary-800 dark:text-primary-200">{receipt}</Text>}
        {claimErrorTx && <Text accessibilityRole="alert" tx={claimErrorTx} className="font-inter text-xs text-danger-700 dark:text-danger-300" />}
      </View>
      {!stackClaim && claimButton}
    </View>
  );
}
