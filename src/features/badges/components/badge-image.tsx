import type { BadgeItem } from '../types';
import * as React from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '@/components/ui/text';
import { LockIcon } from '@/components/ui/icons';
import { Image } from '@/components/ui/image';
import { metricKey, shownProgress } from '../model';

const ringColors = {
  streak: '#D77726',
  quiz: '#3985BE',
  perfect: '#C95154',
  words: '#528941',
  pronunciation: '#8D74B9',
  other: '#748299',
};

export function BadgeImage({
  item,
  size,
  next = false,
}: {
  item: BadgeItem;
  size: number;
  next?: boolean;
}) {
  const { fontScale } = useWindowDimensions();
  const color = ringColors[metricKey(item.metric)];
  const uri = item.imageUrl;
  const path = uri?.split('?')[0];
  // Crop only the ribbon-style catalog PNGs. Custom artwork keeps its original composition.
  const ribbon =
    path?.endsWith('/badges/' + item.code.toLowerCase() + '.png') &&
    /^(STREAK_(7|30|100)|QUIZ_(1|10|50)|PERFECT_(1|10|50)|WORDS_(10|100|500))$/.test(item.code);
  const art = ribbon ? size * 1.52 : size * 0.88;
  const radius = size / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
      className="items-center justify-center"
    >
      <View
        className="items-center justify-center overflow-hidden rounded-full border-2 border-line bg-neutral-100 dark:bg-neutral-800"
        style={{
          width: size,
          height: size,
          filter: item.earned || next ? undefined : 'grayscale(1)',
          ...(item.earned && { borderColor: color }),
        }}
      >
        {uri && (
          <Image
            source={{ uri, cacheKey: 'medal-v2:' + path }}
            placeholder={null}
            contentFit="contain"
            style={{
              width: art,
              height: art,
              opacity: item.earned || next ? 1 : 0.5,
              transform: [{ translateY: ribbon ? size * 0.22 : 0 }],
            }}
          />
        )}
      </View>
      {next && (
        <View className="absolute inset-0">
          <Svg width={size} height={size}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={3}
              strokeDasharray={[circumference, circumference]}
              strokeDashoffset={circumference * (1 - shownProgress(item) / item.threshold)}
              rotation={-90}
              originX={size / 2}
              originY={size / 2}
            />
          </Svg>
        </View>
      )}
      {(size >= 60 || (size >= 40 && fontScale <= 1.2)) && (
        <View className="absolute -bottom-1 rounded-full border border-line bg-surface px-1.5">
          <Text className="text-sm font-extrabold text-foreground">{item.threshold}</Text>
        </View>
      )}
      {!item.earned && !next && (
        <View className="absolute top-0 right-0 size-5 items-center justify-center rounded-full bg-neutral-700">
          <LockIcon width={12} height={12} color="#FFFFFF" />
        </View>
      )}
    </View>
  );
}

export function ProgressBar({ percent, className }: { percent: number; className: string }) {
  return (
    <View
      className={`w-full overflow-hidden rounded-full border border-line bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 ${className}`}
    >
      <View
        className="h-full rounded-full bg-primary-500"
        style={{ width: `${Math.min(100, percent)}%` }}
      />
    </View>
  );
}
