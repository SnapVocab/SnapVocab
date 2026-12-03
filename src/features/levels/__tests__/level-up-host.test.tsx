import type { LevelUp } from '../types';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { claimCelebration, releaseCelebration, useCelebrationLock } from '@/lib/celebration-lock';
import { markLevelUpsSeen, refreshAfterLevelUp, usePendingLevelUps } from '../api';
import { isLevelUpDeferred, LevelUpHost, resetLevelUpSession } from '../level-up-host';

let mockPath = '/';
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ usePathname: () => mockPath, useRouter: () => ({ push: mockPush }) }));
jest.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));
jest.mock('../api', () => ({ usePendingLevelUps: jest.fn(), markLevelUpsSeen: jest.fn(), refreshAfterLevelUp: jest.fn() }));
jest.mock('../components/level-up-modal', () => {
  const RN = require('react-native');
  return {
    LevelUpModal: ({ levelUps, onClose, onViewRoadmap }: { levelUps: { levelNumber: number }[]; onClose: () => void; onViewRoadmap: () => void }) => (
      <RN.View>
        <RN.Text>{`modal:${levelUps.map(l => l.levelNumber).join(',')}`}</RN.Text>
        <RN.Pressable onPress={onClose}><RN.Text>continue</RN.Text></RN.Pressable>
        <RN.Pressable onPress={onViewRoadmap}><RN.Text>view</RN.Text></RN.Pressable>
      </RN.View>
    ),
  };
});

function levelUp(id: number, levelNumber: number): LevelUp {
  return {
    id,
    levelNumber,
    title: 'Tân binh',
    rewardCoin: 20 + 5 * levelNumber,
    rewardItem: null,
    itemGranted: 0,
    fallbackCoin: 0,
    reachedAt: '2026-12-02T03:00:00Z',
  };
}

function pending(data: LevelUp[] | undefined) {
  jest.mocked(usePendingLevelUps).mockReturnValue({ data, refetch: jest.fn() } as unknown as ReturnType<typeof usePendingLevelUps>);
}

describe('level-up host', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLevelUpSession();
    useCelebrationLock.setState({ owner: null });
    mockPath = '/';
  });

  it('waits during a session, then shows every new level-up at once and marks them seen', () => {
    pending([levelUp(1, 2), levelUp(2, 3)]);
    mockPath = '/study/session';
    const { rerender } = render(<LevelUpHost />);
    expect(screen.queryByText(/^modal:/)).toBeNull();

    mockPath = '/learn';
    rerender(<LevelUpHost />);
    expect(screen.getByText('modal:2,3')).toBeTruthy();
    expect(refreshAfterLevelUp).toHaveBeenCalledTimes(1);
    expect(useCelebrationLock.getState().owner).toBe('level-up');

    fireEvent.press(screen.getByText('continue'));
    expect(jest.mocked(markLevelUpsSeen).mock.calls[0][1]).toEqual([1, 2]);
    expect(screen.queryByText(/^modal:/)).toBeNull();
    expect(useCelebrationLock.getState().owner).toBeNull();
  });

  it('never presents a level-up twice in one session, even before /seen succeeds', () => {
    pending([levelUp(1, 2)]);
    const { rerender } = render(<LevelUpHost />);
    fireEvent.press(screen.getByText('continue'));

    rerender(<LevelUpHost />);
    expect(screen.queryByText(/^modal:/)).toBeNull();
  });

  it('waits while a badge modal holds the celebration lock', () => {
    pending([levelUp(1, 5)]);
    claimCelebration('badge');
    render(<LevelUpHost />);
    expect(screen.queryByText(/^modal:/)).toBeNull();

    act(() => releaseCelebration('badge'));
    expect(screen.getByText('modal:5')).toBeTruthy();
  });

  it('opens the roadmap from the popup', () => {
    pending([levelUp(1, 10)]);
    render(<LevelUpHost />);
    fireEvent.press(screen.getByText('view'));
    expect(mockPush).toHaveBeenCalledWith('/level-progress');
    expect(markLevelUpsSeen).toHaveBeenCalled();
  });

  it('defers on learning sessions and pronunciation exercises only', () => {
    expect(isLevelUpDeferred('/study/quiz-session')).toBe(true);
    expect(isLevelUpDeferred('/study/quiz-result')).toBe(true);
    expect(isLevelUpDeferred('/pronunciation/12')).toBe(true);
    expect(isLevelUpDeferred('/pronunciation/lesson/3')).toBe(true);
    expect(isLevelUpDeferred('/pronunciation')).toBe(false);
    expect(isLevelUpDeferred('/study/select')).toBe(false);
    expect(isLevelUpDeferred('/')).toBe(false);
  });
});
