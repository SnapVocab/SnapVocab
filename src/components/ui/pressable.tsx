import type { PressableProps } from 'react-native';
import { Pressable as NativePressable } from 'react-native';

// One mid-grey wash that shows on light and dark surfaces alike. It must NOT change with the theme: when the ripple
// changes in the same update as the background/border colours, Android keeps the old colours until the next restart.
const RIPPLE = { color: 'rgba(128, 134, 150, 0.18)', foreground: true };

const DEFAULT_PRESS_RETENTION = { top: 20, right: 20, bottom: 20, left: 20 };

/** Pressable with a consistent Android touch ripple and generous press retention. */
export function Pressable({ android_ripple, pressRetentionOffset, ...props }: PressableProps) {
  return (
    <NativePressable
      android_ripple={android_ripple ?? RIPPLE}
      pressRetentionOffset={pressRetentionOffset ?? DEFAULT_PRESS_RETENTION}
      {...props}
    />
  );
}
