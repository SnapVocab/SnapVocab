import type { LevelRoadmap, LevelStep, LevelUp } from '../types';
import { visibleSteps } from '../components/level-roadmap';
import { summarize } from '../components/level-up-modal';

jest.mock('lottie-react-native', () => 'LottieView');

const frame = { code: 'FRAME_BRONZE_LEARNER', name: 'Khung Đồng', type: 'AVATAR_FRAME' as const, imageUrl: null };

function step(n: number, withItem = false): LevelStep {
  return { levelNumber: n, title: null, requiredExp: 50 * (n - 1), rewardCoin: 20 + 5 * n, rewardItem: withItem ? frame : null };
}

describe('level-up reward summary', () => {
  it('adds the Coin of every level and lists each item with whether it was granted', () => {
    const levelUps: LevelUp[] = [
      { id: 1, levelNumber: 9, title: null, rewardCoin: 65, rewardItem: null, itemGranted: 0, fallbackCoin: 0, reachedAt: '' },
      { id: 2, levelNumber: 10, title: null, rewardCoin: 70, rewardItem: frame, itemGranted: 0, fallbackCoin: 175, reachedAt: '' },
    ];
    expect(summarize(levelUps)).toEqual({ coin: 135, items: [{ item: frame, granted: false, fallbackCoin: 175 }] });
  });
});

describe('level roadmap', () => {
  const roadmap: LevelRoadmap = {
    totalXp: 400,
    currentLevel: 5,
    levels: Array.from({ length: 50 }, (_, i) => step(i + 1, [5, 10, 15, 20, 30, 40, 50].includes(i + 1))),
  };

  it('shows the current level, the next four and every later milestone when collapsed', () => {
    expect(visibleSteps(roadmap, false).map(s => s.levelNumber)).toEqual([5, 6, 7, 8, 9, 10, 15, 20, 30, 40, 50]);
  });

  it('shows all levels when expanded', () => {
    expect(visibleSteps(roadmap, true)).toHaveLength(50);
  });
});
