import { Stack } from 'expo-router';

import { BadgeUnlockHost } from '@/features/badges';
import { LevelUpHost } from '@/features/levels';

export default function AppLayout() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="lookup" />
        <Stack.Screen name="word-detail" />
        <Stack.Screen name="my-words" />
        <Stack.Screen name="collections" />
        <Stack.Screen name="collections/[id]" />
        <Stack.Screen name="collections/create-topic" />
        <Stack.Screen name="study/select" />
        <Stack.Screen name="study/session" />
        <Stack.Screen name="scan-result" />
        <Stack.Screen name="scan-save" />
        <Stack.Screen name="template-builder" />
        <Stack.Screen name="profile/inventory" />
        <Stack.Screen name="profile/wallet" />
        <Stack.Screen name="profile/achievements" />
        <Stack.Screen name="stats" />
        <Stack.Screen name="leech-words" />
        <Stack.Screen name="import-collection" />
        <Stack.Screen name="level-progress" />
        <Stack.Screen name="leaderboard" />
        <Stack.Screen name="story/index" />
        <Stack.Screen name="story/[id]" />
        <Stack.Screen name="pronunciation/index" />
        <Stack.Screen name="pronunciation/lesson/[id]" />
        <Stack.Screen name="pronunciation/[id]" />
      </Stack>
      {/* Badge sync on open/foreground and the unlock modal (achievements_ui.md §7, §9). */}
      <BadgeUnlockHost />
      {/* Level-up popup with the reward it paid, outside learning sessions. */}
      <LevelUpHost />
    </>
  );
}
