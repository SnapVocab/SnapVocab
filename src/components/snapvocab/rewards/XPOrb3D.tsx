import type { GameVisualProps } from '../core/GameVisual';
import * as React from 'react';
import { Image } from 'react-native';
import { GameVisual } from '../core/GameVisual';
import { resolveVisualSize } from '../core/SnapVocabVisualSize';

/** Kept for existing call sites; the badge never moves (a bobbing icon read as the popup jumping). */
export type XPOrbAnimation = 'none' | 'pulse' | 'float';

export type XPOrb3DProps = {
  animation?: XPOrbAnimation;
} & GameVisualProps;

const XP_BADGE = require('@/assets/images/xp-badge.png');

/** The app's one XP icon: the green hexagon "XP" badge, the same everywhere XP is shown. */
export function XPOrb3D({
  size = 'md',
  style,
  testID,
  accessibilityLabel = 'XP',
}: XPOrb3DProps) {
  const numericSize = resolveVisualSize(size);
  return (
    <GameVisual size={size} style={style} testID={testID} accessibilityLabel={accessibilityLabel}>
      <Image source={XP_BADGE} style={{ width: numericSize, height: numericSize }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </GameVisual>
  );
}
