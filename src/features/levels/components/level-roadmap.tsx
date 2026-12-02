import type { LevelRoadmap, LevelStep } from '../types';
import * as React from 'react';
import { Image, View } from 'react-native';
import { Coin3D } from '@/components/snapvocab';
import { Pressable, Text } from '@/components/ui';
import { CheckIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';
import { levelTitle } from '../copy';

/** How many levels after the current one the collapsed list shows (milestones further out are always listed). */
const AHEAD = 4;

/**
 * Collapsed: the current level, the next few and every later milestone with an item, so the learner sees both the
 * next step and what is worth aiming for. Expanded: all levels.
 */
export function visibleSteps(roadmap: LevelRoadmap, expanded: boolean): LevelStep[] {
  if (expanded)
    return roadmap.levels;
  const current = roadmap.currentLevel;
  return roadmap.levels.filter(step => (step.levelNumber >= current && step.levelNumber <= current + AHEAD)
    || (step.levelNumber > current && step.rewardItem !== null));
}

export function LevelRoadmapSection({ roadmap }: { roadmap: LevelRoadmap }) {
  const [expanded, setExpanded] = React.useState(false);
  if (roadmap.levels.length === 0)
    return null;
  const steps = visibleSteps(roadmap, expanded);

  return (
    <View className="mb-4 rounded-3xl border border-line bg-surface p-4" testID="level-roadmap">
      <Text className="font-nunito text-lg font-black text-neutral-900 dark:text-white">{translate('levels.roadmap.title')}</Text>
      <Text className="mt-0.5 mb-3 font-inter text-[13px] text-neutral-500 dark:text-neutral-300">{translate('levels.roadmap.subtitle')}</Text>
      {steps.map((step, index) => {
        const gap = index > 0 && step.levelNumber - steps[index - 1].levelNumber > 1;
        return (
          <React.Fragment key={step.levelNumber}>
            {gap && <View className="my-0.5 ml-[17px] h-3 w-0.5 rounded-full bg-neutral-200 dark:bg-neutral-700" />}
            <StepRow step={step} totalXp={roadmap.totalXp} current={step.levelNumber === roadmap.currentLevel} />
          </React.Fragment>
        );
      })}
      <Pressable
        accessibilityRole="button"
        onPress={() => setExpanded(v => !v)}
        className="mt-2 min-h-11 items-center justify-center rounded-xl active:bg-pressed"
        testID="level-roadmap-toggle"
      >
        <Text className="font-nunito text-[14px] font-extrabold text-info-700 dark:text-info-400">
          {translate(expanded ? 'levels.roadmap.collapse' : 'levels.roadmap.expand', { count: roadmap.levels.length })}
        </Text>
      </Pressable>
    </View>
  );
}

function StepRow({ step, totalXp, current }: { step: LevelStep; totalXp: number; current: boolean }) {
  const reached = step.requiredExp <= totalXp;
  const circle = current
    ? 'bg-info-600 border-info-700'
    : reached
      ? 'bg-success-500 border-success-600'
      : 'bg-neutral-100 border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700';
  return (
    <View
      className={`flex-row items-center gap-3 rounded-2xl p-2 ${current ? 'bg-info-50 dark:bg-info-700/20' : ''}`}
      testID={`level-step-${step.levelNumber}`}
    >
      <View className={`size-9 items-center justify-center rounded-full border-2 ${circle}`}>
        {reached && !current
          ? <CheckIcon color="#FFFFFF" width={16} height={16} />
          : (
              <Text className={`font-nunito text-[14px] font-black ${current ? 'text-white' : 'text-neutral-600 dark:text-neutral-300'}`}>
                {step.levelNumber}
              </Text>
            )}
      </View>
      <View className="flex-1">
        <Text numberOfLines={2} className="font-nunito text-[15px] font-extrabold text-neutral-900 dark:text-white">
          {/* The current row is already highlighted; a "(current)" suffix only got truncated. */}
          {translate('progressUx.level', { count: step.levelNumber, title: levelTitle(step) })}
        </Text>
        <Text className="font-inter text-[12px] text-neutral-500 dark:text-neutral-400">
          {reached
            ? translate('levels.roadmap.reached')
            : translate('levels.roadmap.needs', { xp: (step.requiredExp - totalXp).toLocaleString() })}
        </Text>
      </View>
      <View className="items-end gap-1">
        {step.rewardCoin > 0 && (
          <View className="flex-row items-center gap-1">
            <Coin3D size={16} />
            <Text className="font-nunito text-[13px] font-extrabold text-reward-700 dark:text-reward-300">{`+${step.rewardCoin}`}</Text>
          </View>
        )}
        {step.rewardItem && (
          <View className="max-w-[130px] flex-row items-center gap-1">
            {step.rewardItem.imageUrl
              ? <Image source={{ uri: step.rewardItem.imageUrl }} style={{ width: 18, height: 18 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              : null}
            <Text numberOfLines={1} className="shrink font-inter text-[12px] font-semibold text-neutral-700 dark:text-neutral-200">{step.rewardItem.name}</Text>
          </View>
        )}
      </View>
    </View>
  );
}
