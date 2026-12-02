import type { StyleProp, ViewStyle } from 'react-native';
import type { CoinVisualSize } from './coin-3d';
import * as React from 'react';
import { Image, View } from 'react-native';
import { SIZES } from './coin-3d';

/** Kept for existing call sites; the badge never moves. */
export type XPOrbAnimation = 'none' | 'pulse' | 'float';

export type XPOrb3DProps = {
  size?: CoinVisualSize | number;
  animation?: XPOrbAnimation;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
};

const XP_BADGE = require('@/assets/images/xp-badge.png');

/** Same green hexagon "XP" badge as `@/components/snapvocab` XPOrb3D. */
export function XPOrb3D({
  size = 'md',
  style,
  testID,
  accessibilityLabel = 'XP',
}: XPOrb3DProps) {
  const numericSize = typeof size === 'number' ? size : SIZES[size] || 48;
  return (
    <View testID={testID} accessibilityLabel={accessibilityLabel} style={[{ width: numericSize, height: numericSize }, style]}>
      <Image source={XP_BADGE} style={{ width: numericSize, height: numericSize }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </View>
  );
}
