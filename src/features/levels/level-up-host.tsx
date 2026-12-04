import type { Href } from 'expo-router';
import type { LevelUp } from './types';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'expo-router';
import * as React from 'react';
import { AppState } from 'react-native';
import { claimCelebration, releaseCelebration, useCelebrationLock } from '@/lib/celebration-lock';
import { markLevelUpsSeen, refreshAfterLevelUp, usePendingLevelUps } from './api';
import { LevelUpModal } from './components/level-up-modal';

const LOCK = 'level-up';

/** Routes where the popup waits: an active learning session and the Quiz Result (it has its own celebration). */
export const LEVEL_UP_DEFERRED_ROUTES = ['/study/session', '/study/quiz-session', '/study/quiz-result', '/pronunciation/lesson'];

// A pronunciation exercise ('/pronunciation/12') is a session too; the lesson list is not.
const PRONUNCIATION_EXERCISE = /^\/pronunciation\/\d+$/;

export function isLevelUpDeferred(pathname: string): boolean {
  return PRONUNCIATION_EXERCISE.test(pathname) || LEVEL_UP_DEFERRED_ROUTES.some(route => pathname === route || pathname.startsWith(`${route}/`));
}

/** Ids presented this app session: never presented twice, even when `/seen` failed. */
const shownIds = new Set<number>();

/**
 * Mounted once inside the signed-in stack. The pending list refetches whenever an action awards XP (its key sits under
 * ['gamification', 'xp']) and on foreground; new level-ups open one popup at the first route outside a session.
 */
export function LevelUpHost() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { data, refetch } = usePendingLevelUps();
  const lockOwner = useCelebrationLock(s => s.owner);
  const [current, setCurrent] = React.useState<LevelUp[] | null>(null);

  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active')
        void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  React.useEffect(() => {
    if (current || !data || isLevelUpDeferred(pathname))
      return;
    const pending = data.filter(l => !shownIds.has(l.id));
    if (pending.length === 0 || !claimCelebration(LOCK))
      return;
    pending.forEach(l => shownIds.add(l.id));
    setCurrent(pending);
    void refreshAfterLevelUp(queryClient);
  }, [current, data, pathname, lockOwner, queryClient]);

  if (!current)
    return null;

  const close = () => {
    void markLevelUpsSeen(queryClient, current.map(l => l.id));
    setCurrent(null);
    releaseCelebration(LOCK);
  };
  const viewRoadmap = () => {
    close();
    if (pathname !== '/level-progress')
      router.push('/level-progress' as Href);
  };

  return <LevelUpModal levelUps={current} onClose={close} onViewRoadmap={viewRoadmap} />;
}

/** Test hook: forget what this session presented. */
export function resetLevelUpSession() {
  shownIds.clear();
}
