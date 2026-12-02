import { create } from 'zustand';

/**
 * One celebration modal at a time (new badge, level-up). A host claims the lock before it opens and releases it when
 * it closes; another host waits for the release instead of stacking a second modal on top.
 */
export const useCelebrationLock = create<{ owner: string | null }>(() => ({ owner: null }));

/** True when `owner` holds the lock now (it was free or already held by `owner`). */
export function claimCelebration(owner: string): boolean {
  const current = useCelebrationLock.getState().owner;
  if (current && current !== owner)
    return false;
  useCelebrationLock.setState({ owner });
  return true;
}

export function releaseCelebration(owner: string) {
  if (useCelebrationLock.getState().owner === owner)
    useCelebrationLock.setState({ owner: null });
}
