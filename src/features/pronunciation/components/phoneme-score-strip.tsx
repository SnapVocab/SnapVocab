import type { PhonemeScoreDto } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';

export function scoreTone(score: number) {
  if (score >= 85) {
    return {
      chip: 'border-emerald-300/80 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/15',
      text: 'text-emerald-800 dark:text-emerald-200',
      scoreText: 'text-emerald-700 dark:text-emerald-300',
      accentHex: '#059669',
      accentDarkHex: '#34D399',
    };
  }
  if (score >= 70) {
    return {
      chip: 'border-amber-300/80 bg-amber-50/80 dark:border-amber-500/30 dark:bg-amber-500/15',
      text: 'text-amber-800 dark:text-amber-200',
      scoreText: 'text-amber-700 dark:text-amber-300',
      accentHex: '#D97706',
      accentDarkHex: '#FBBF24',
    };
  }
  return {
    chip: 'border-rose-300/80 bg-rose-50/80 dark:border-rose-500/30 dark:bg-rose-500/15',
    text: 'text-rose-800 dark:text-rose-200',
    scoreText: 'text-rose-700 dark:text-rose-300',
    accentHex: '#E11D48',
    accentDarkHex: '#FB7185',
  };
}

type Props = {
  phonemes: PhonemeScoreDto[];
  showLegend?: boolean;
};

export function PhonemeScoreStrip({ phonemes, showLegend = false }: Props) {
  if (phonemes.length === 0)
    return null;

  return (
    <View className="mt-3.5">
      <Text className="mb-2 font-inter text-xs font-bold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">
        {translate('pronunciation.phoneme_breakdown')}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {phonemes.map((item, idx) => {
          const tone = scoreTone(item.accuracyScore);
          const symbol = item.phoneme.startsWith('/') ? item.phoneme : `/${item.phoneme}/`;
          return (
            <View
              key={`${symbol}-${idx}`}
              className={`min-h-[38px] flex-row items-center gap-1.5 rounded-xl border px-3 py-1.5 ${tone.chip}`}
            >
              <Text className={`font-nunito text-sm font-black ${tone.text}`}>
                {symbol}
              </Text>
              <Text className={`font-inter text-xs font-extrabold ${tone.scoreText}`}>
                {`${item.accuracyScore}%`}
              </Text>
            </View>
          );
        })}
      </View>

      {showLegend && (
        <View className="mt-2.5 flex-row flex-wrap items-center gap-3">
          <LegendDot colorClass="bg-emerald-500" label={translate('pronunciation.phoneme_legend_good')} />
          <LegendDot colorClass="bg-amber-500" label={translate('pronunciation.phoneme_legend_ok')} />
          <LegendDot colorClass="bg-rose-500" label={translate('pronunciation.phoneme_legend_weak')} />
        </View>
      )}
    </View>
  );
}

function LegendDot({ colorClass, label }: { colorClass: string; label: string }) {
  return (
    <View className="flex-row items-center gap-1.5">
      <View className={`size-2 rounded-full ${colorClass}`} />
      <Text className="font-inter text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
        {label}
      </Text>
    </View>
  );
}
