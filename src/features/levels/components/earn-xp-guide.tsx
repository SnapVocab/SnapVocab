import type { TxKeyPath } from '@/lib/i18n';
import * as React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';

/** Mirrors the backend awards: StudyService (2/card), QuizService (10/correct), pronunciation 2-15, missions, badges. */
const WAYS: { label: TxKeyPath; xp: TxKeyPath; boosted: boolean }[] = [
  { label: 'levels.earn.review', xp: 'levels.earn.review_xp', boosted: true },
  { label: 'levels.earn.quiz', xp: 'levels.earn.quiz_xp', boosted: true },
  { label: 'levels.earn.pronunciation', xp: 'levels.earn.pronunciation_xp', boosted: true },
  { label: 'levels.earn.missions', xp: 'levels.earn.missions_xp', boosted: false },
  { label: 'levels.earn.badges', xp: 'levels.earn.badges_xp', boosted: false },
];

export function EarnXpGuide() {
  return (
    <View className="mb-4 rounded-3xl border border-line bg-surface p-4" testID="earn-xp-guide">
      <Text className="mb-2 font-nunito text-lg font-black text-neutral-900 dark:text-white">{translate('levels.earn.title')}</Text>
      {WAYS.map(way => (
        <View key={way.label} className="flex-row items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
          <Text className="flex-1 font-inter text-[14px] text-neutral-700 dark:text-neutral-200">
            {translate(way.label)}
            {way.boosted ? <Text className="font-inter text-[12px] text-info-600 dark:text-info-400">{`  ${translate('levels.earn.boost_tag')}`}</Text> : null}
          </Text>
          <Text className="font-nunito text-[14px] font-extrabold text-info-700 dark:text-info-400">{translate(way.xp)}</Text>
        </View>
      ))}
      <Text className="mt-2 font-inter text-[12px] text-neutral-500 dark:text-neutral-400">{translate('levels.earn.boost_note')}</Text>
    </View>
  );
}
