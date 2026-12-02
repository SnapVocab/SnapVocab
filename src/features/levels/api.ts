import type { QueryClient } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import type { ApiResponse, User } from '../auth/api';
import type { LevelRoadmap, LevelUp } from './types';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { client } from '@/lib/api';

// Under ['gamification', 'xp'] on purpose: every action that awards XP already invalidates that key, which then
// also refetches the roadmap and the pending level-ups.
export const levelRoadmapKey = ['gamification', 'xp', 'levels'] as const;
export const pendingLevelUpsKey = ['gamification', 'xp', 'level-ups'] as const;

export function useLevelRoadmap() {
  return useQuery<LevelRoadmap, AxiosError>({
    queryKey: levelRoadmapKey,
    queryFn: async () =>
      (await client<ApiResponse<LevelRoadmap>>({ url: '/api/gamification/levels', method: 'GET' })).data.data,
    staleTime: 60 * 1000,
  });
}

export function usePendingLevelUps(enabled = true) {
  return useQuery<LevelUp[], AxiosError>({
    queryKey: pendingLevelUpsKey,
    queryFn: async () =>
      (await client<ApiResponse<LevelUp[]>>({ url: '/api/gamification/level-ups/pending', method: 'GET' })).data.data,
    enabled,
    retry: false,
  });
}

/** Marks the celebrated level-ups; a failure only means they are shown once more on the next launch. */
export async function markLevelUpsSeen(queryClient: QueryClient, ids: number[]): Promise<void> {
  const unique = [...new Set(ids)];
  if (unique.length === 0)
    return;
  queryClient.setQueryData<LevelUp[]>(pendingLevelUpsKey, old => old?.filter(l => !unique.includes(l.id)));
  try {
    await client({ url: '/api/gamification/level-ups/seen', method: 'POST', data: { ids: unique } });
  }
  catch {
    // Kept unseen on the server; the host skips ids it already presented this session.
  }
}

/** A level-up paid Coin (and maybe an item): pull the new balance so the header and Shop agree. */
export async function refreshAfterLevelUp(queryClient: QueryClient): Promise<void> {
  void queryClient.invalidateQueries({ queryKey: ['shop'] });
  try {
    const me = (await client<ApiResponse<User>>({ url: '/api/users/me', method: 'GET' })).data.data;
    useAuthStore.getState().updateUser(me);
    queryClient.setQueryData(['me'], me);
  }
  catch {
    void queryClient.invalidateQueries({ queryKey: ['me'] });
  }
}
