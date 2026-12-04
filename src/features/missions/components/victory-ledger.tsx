import type { GrantedNotice } from '../model';
import type { DailyMission } from '../types';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';
import { MissionRewards } from './mission-card';
import { MissionIcon } from './mission-icon';

type VictoryLedgerProps = {
  missions: DailyMission[];
  receipts: Record<number, GrantedNotice>;
  ended: boolean;
  onContinueLearning: () => void;
};

export function VictoryLedger({ missions, receipts, ended, onContinueLearning }: VictoryLedgerProps) {
  const rows = [...missions].sort((a, b) => a.slot - b.slot);
  const total = rows.reduce((sum, mission) => {
    const reward = receipts[mission.id] ?? mission.reward;
    return { coin: sum.coin + reward.coin, xp: sum.xp + reward.xp };
  }, { coin: 0, xp: 0 });
  // The daily-list API returns the offer. Only the claim receipt distinguishes an item from fallback Coin.
  const hasUnconfirmedItem = rows.some(m => m.reward.itemCode && !receipts[m.id]);
  return (
    <View testID="missions-victory-ledger" className="mx-2 gap-2 rounded-2xl bg-surface p-3">
      {rows.map((mission) => {
        const receipt = receipts[mission.id];
        const reward = receipt ?? mission.reward;
        const item = receipt ? receipt.item : mission.reward.itemName;
        return (
          <View key={mission.id} className="flex-row items-center gap-2.5 border-b border-line py-2.5">
            <MissionIcon category={mission.category} />
            <View className="flex-1 gap-1">
              <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">{mission.name}</Text>
              <MissionRewards coin={reward.coin} xp={reward.xp} />
              {item && <Text className="font-inter text-xs text-neutral-600 dark:text-neutral-300">{translate(receipt ? 'missions.item' : 'missions.item_offer', { item })}</Text>}
            </View>
            <View className="rounded-full bg-primary-100 px-2 py-1 dark:bg-[#28402A]">
              <Text className="font-nunito text-xs font-extrabold text-primary-900 dark:text-primary-200">{`✓ ${translate('missions.claimed')}`}</Text>
            </View>
          </View>
        );
      })}
      <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-xl bg-primary-100 p-3 dark:bg-[#28402A]">
        <Text className="font-nunito text-sm font-black text-mascot-navy dark:text-white">
          {translate(hasUnconfirmedItem ? 'missions.base_rewards' : ended ? 'missions.earned_yesterday' : 'missions.total_today')}
        </Text>
        <MissionRewards coin={total.coin} xp={total.xp} />
      </View>
      <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-raised p-2">
        <Text tx={ended ? 'missions.ended_pull_hint' : 'missions.next_day_title'} className="min-w-24 flex-1 font-inter text-xs text-neutral-700 dark:text-neutral-200" />
        <Pressable accessibilityRole="button" onPress={onContinueLearning} className="min-h-11 justify-center rounded-xl bg-brand px-3 active:opacity-80">
          <Text tx="missions.next_day_cta" className="font-nunito text-sm font-black text-[#15240A] dark:text-[#15240A]" />
        </Pressable>
      </View>
    </View>
  );
}
