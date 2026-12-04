import { useRouter } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Rect } from 'react-native-svg';
import { Button, Text } from '@/components/ui';

/** Loading placeholder: a pulsing block shaped like the content, never a spinner or zeros. */
export function SkeletonPulse({ children, className }: { children: React.ReactNode; className?: string }) {
  const { t } = useTranslation();
  const opacity = useSharedValue(1);

  React.useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.45, { duration: 750 }), withTiming(1, { duration: 750 })),
      -1,
    );
  }, [opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      accessibilityRole="progressbar"
      accessibilityLabel={t('progressUx.loading')}
      accessibilityState={{ busy: true }}
      style={style}
      className={className}
    >
      {children}
    </Animated.View>
  );
}

export function Bone({ className = '' }: { className?: string }) {
  return <View className={`rounded-md bg-neutral-200 dark:bg-neutral-700 ${className}`} />;
}

/** A section's loading state: optional title bar above a card of `rows` text bars. */
export function CardSkeleton({ titled = false, rows = 2, className = 'mb-3' }: { titled?: boolean; rows?: number; className?: string }) {
  return (
    <SkeletonPulse className={`gap-2 ${titled ? 'px-1 pt-1' : ''} ${className}`}>
      {titled && <Bone className="h-4 w-32" />}
      <View className="gap-2.5 rounded-2xl border border-line bg-surface p-3.5">
        <Bone className="h-6 w-2/5" />
        {Array.from({ length: rows }, (_, i) => (
          <Bone key={i} className={`h-3 ${i % 2 ? 'w-1/2' : 'w-4/5'}`} />
        ))}
      </View>
    </SkeletonPulse>
  );
}

export type LearningActionProps = {
  secondary?: boolean;
  label?: string;
  route?: string;
  onPress?: () => void;
};

export function LearningAction({
  secondary = false,
  label,
  route = '/(app)/(tabs)/learn',
  onPress,
}: LearningActionProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const handlePress = () => {
    if (onPress) {
      onPress();
      return;
    }
    router.push(route as any);
  };

  // Same CTA as Quiz/Missions: shared Button, white text.
  return (
    <Button
      variant={secondary ? 'secondary' : 'primary'}
      label={label || t('progressUx.start')}
      textClassName="font-nunito"
      onPress={handlePress}
    />
  );
}

/** A failed query is an error, never zeros or an empty/success state. */
export function SectionError({ onRetry, message }: { onRetry: () => void; message?: string }) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityRole="alert"
      className="mb-3 gap-2 rounded-2xl border border-line bg-surface p-3.5"
    >
      <Text className="font-inter text-[13px] text-neutral-500">{message ?? t('progressUx.loadError')}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onRetry}
        className="self-start rounded-xl bg-neutral-100 px-3 py-1.5 dark:bg-neutral-800"
      >
        <Text className="font-nunito text-xs font-bold text-neutral-700 dark:text-neutral-200">
          {t('progressUx.retry')}
        </Text>
      </Pressable>
    </View>
  );
}

/** XP/level progress is always blue (info-500); pass a color only for other quantities. */
export function RatioBar({ progress, label, color = '#1CB0F6' }: { progress: number; label: string; color?: string }) {
  const value = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      className="overflow-hidden rounded-full bg-line dark:bg-edge"
    >
      <Svg width="100%" height={10} viewBox="0 0 100 10" preserveAspectRatio="none">
        <Rect width={value * 100} height={10} fill={color} />
      </Svg>
    </View>
  );
}

export type SegmentItem = {
  value: number;
  color: string;
  label: string;
};

export function MultiSegmentBar({
  segments,
  label,
}: {
  segments: SegmentItem[];
  label: string;
}) {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);

  const calculatedSegments = React.useMemo(() => {
    if (total === 0) {
      return [];
    }
    let acc = 0;
    return segments
      .filter(seg => seg.value > 0)
      .map((seg) => {
        const segmentPercent = (seg.value / total) * 100;
        const x = acc;
        acc += segmentPercent;
        return {
          ...seg,
          x,
          width: segmentPercent,
        };
      });
  }, [segments, total]);

  if (total === 0) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: 0 }}
        className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
      />
    );
  }

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: 100 }}
      className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
    >
      <Svg width="100%" height={10} viewBox="0 0 100 10" preserveAspectRatio="none">
        {calculatedSegments.map(seg => (
          <Rect
            key={seg.label}
            x={seg.x}
            y={0}
            width={seg.width}
            height={10}
            fill={seg.color}
          />
        ))}
      </Svg>
    </View>
  );
}

export type StatValueProps = {
  value: string | number;
  label: string;
  dotColor?: string;
};

export function StatValue({ value, label, dotColor }: StatValueProps) {
  return (
    <View className="flex-1 gap-1">
      <Text numberOfLines={1} adjustsFontSizeToFit className="font-nunito text-2xl font-extrabold text-neutral-900 dark:text-white">
        {value}
      </Text>
      <View className="flex-row items-center gap-1.5 pr-1">
        {dotColor && (
          <View
            className="size-2 rounded-full"
            style={{ backgroundColor: dotColor }}
          />
        )}
        {/* shrink: a long label wraps inside its column instead of running into the next one. */}
        <Text className="shrink text-xs font-semibold text-neutral-500 dark:text-neutral-400">
          {label}
        </Text>
      </View>
    </View>
  );
}
