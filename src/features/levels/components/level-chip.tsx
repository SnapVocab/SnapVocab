import * as React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';

/** "Lv 12": the learner's level by total XP. Renders nothing without a level (levels not set up). */
export function LevelChip({ level, size = 'sm', className = '' }: { level: number | null | undefined; size?: 'sm' | 'md'; className?: string }) {
  if (!level)
    return null;
  return (
    <View
      accessibilityLabel={translate('progressUx.levelNumber', { count: level })}
      className={`shrink-0 rounded-full border border-info-700 bg-info-600 ${size === 'md' ? 'px-2 py-0.5' : 'px-1.5 py-px'} ${className}`}
      testID="level-chip"
    >
      <Text allowFontScaling={false} className={`font-nunito font-black text-white ${size === 'md' ? 'text-[12px]' : 'text-[10px]'}`}>
        {translate('levels.chip', { level })}
      </Text>
    </View>
  );
}
