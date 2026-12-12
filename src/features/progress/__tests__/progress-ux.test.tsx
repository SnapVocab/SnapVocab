import type { ProgressSummaryDTO, StreakDTO } from '../types';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { useProgressHistory } from '../api';
import {
  AccuracyStatsCard,
  ActivityHistoryChart,
  LearningStateCard,
  LevelOverviewCard,
  MascotAdviceCard,
  QuickOverviewRow,
  StreakStatsCard,
} from '../components';

jest.mock('../api', () => ({ useProgressHistory: jest.fn() }));
// The fallback for builds with SRS switched off; progress-srs.test.tsx covers the shipped (on) state.
// A fixed "today" makes the history windows deterministic.
jest.mock('../utils', () => ({
  ...jest.requireActual('../utils'),
  SRS_ENABLED: false,
  vietnamToday: () => '2026-10-10',
}));
jest.mock('@/components/ui/surface', () => ({ useSurface: () => ({ textMuted: '#999' }) }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));
jest.mock('@/components/ui', () => {
  const RN = require('react-native');
  return {
    Text: RN.Text,
    Button: ({ label, onPress }: { label: string; onPress: () => void }) => (
      <RN.Pressable accessibilityRole="button" onPress={onPress}>
        <RN.Text>{label}</RN.Text>
      </RN.Pressable>
    ),
  };
});
jest.mock('@/components/snapvocab', () => ({
  XPOrb3D: require('react-native').View,
  StreakFlame3D: require('react-native').View,
}));
jest.mock('@/components/Snapy', () => ({
  Snapy: require('react-native').View,
}));
jest.mock('react-i18next', () => ({
  // @/lib/i18n registers this plugin at import time.
  initReactI18next: { type: '3rdParty', init: () => {} },
  useTranslation: () => ({
    i18n: { language: 'vi' },
    t: (key: string, args: Record<string, unknown> = {}) => {
      const copy = require('@/translations/vi.json').progressUx[key.split('.').at(-1)!];
      if (!copy) {
        return key;
      }
      return copy.replace(/\{\{(\w+)\}\}/g, (_: string, name: string) => String(args[name] ?? ''));
    },
  }),
}));

function summaryOf(overrides: Partial<ProgressSummaryDTO> = {}): ProgressSummaryDTO {
  return {
    totalWords: 0,
    learnedCount: 0,
    reviewingCount: 0,
    masteredCount: 0,
    dueCount: 0,
    accuracy: null,
    reviewCount: 0,
    completedQuizCount: 0,
    ...overrides,
  };
}
function streakOf(overrides: Partial<StreakDTO> = {}): StreakDTO {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastStudiedDate: null,
    ...overrides,
  };
}

function mockHistory(buckets: { periodStart: string; eventCount: number; activeDays: number }[]) {
  jest.mocked(useProgressHistory).mockReturnValue({
    data: {
      period: 'DAY',
      from: buckets[0]?.periodStart ?? '2026-10-01',
      to: '2026-10-10',
      buckets,
    },
    isLoading: false,
    isError: false,
  } as ReturnType<typeof useProgressHistory>);
}

describe('progress UX with SRS metrics switched off', () => {
  afterEach(cleanup);

  describe('srs-dependent metrics are not presented as real data', () => {
    it('vocabulary card shows an honest unavailable note and no repeated total or state split', () => {
      render(<LearningStateCard summary={summaryOf({ totalWords: 5, dueCount: 3 })} />);
      expect(screen.queryByText('5 từ trong kho học')).toBeNull();
      expect(screen.getByText(/ôn tập SRS\) sẽ có trong bản cập nhật sau/)).toBeTruthy();
      expect(screen.queryByText('Chưa học')).toBeNull();
      expect(screen.queryByText('Thành thạo')).toBeNull();
      expect(screen.queryByText('Ôn tập ngay')).toBeNull();
      expect(screen.getByText('Làm bài Quiz')).toBeTruthy();
    });

    it('vocabulary card with no words points to capturing words', () => {
      render(<LearningStateCard summary={summaryOf()} />);
      expect(screen.getByText('Khám phá từ mới')).toBeTruthy();
    });

    it('quick overview shows completed quizzes instead of the due count', () => {
      render(
        <QuickOverviewRow
          summary={summaryOf({ totalWords: 4, dueCount: 9, completedQuizCount: 2 })}
          streak={streakOf({ currentStreak: 1 })}
        />,
      );
      expect(screen.getByText('Quiz hoàn thành')).toBeTruthy();
      expect(screen.getByText('2')).toBeTruthy();
      expect(screen.queryByText('Cần ôn')).toBeNull();
      expect(screen.queryByText('9')).toBeNull();
    });

    it('performance hides "Lượt ôn" and does not count reviews as data', () => {
      render(<AccuracyStatsCard summary={summaryOf({ reviewCount: 7 })} />);
      expect(screen.getByText('Chưa có dữ liệu hiệu suất')).toBeTruthy();
      expect(
        screen.getByText('Hoàn thành bài Quiz đầu tiên để theo dõi độ chính xác.'),
      ).toBeTruthy();
      expect(screen.queryByText('Lượt ôn')).toBeNull();
    });

    it('performance shows quiz accuracy, not the quiz count already in the activity row', () => {
      render(<AccuracyStatsCard summary={summaryOf({ accuracy: 0.8, completedQuizCount: 3 })} />);
      expect(screen.getByText('80%')).toBeTruthy();
      expect(screen.queryByText('3')).toBeNull();
      expect(screen.queryByText('Lượt ôn')).toBeNull();
    });

    it('mascot never tells the learner words are due', () => {
      render(
        <MascotAdviceCard
          summary={summaryOf({ totalWords: 3, savedWords: 3, dueCount: 5 })}
          streak={streakOf()}
        />,
      );
      expect(screen.queryByText(/cần ôn/)).toBeNull();
      expect(screen.getByText('Bạn đã lưu 3 từ!')).toBeTruthy();
      expect(
        screen.getByText('Làm quiz, ôn thẻ hoặc lưu từ đã quét hôm nay để bắt đầu chuỗi ngày học.'),
      ).toBeTruthy();
    });

    it('mascot generic tip uses real copy, not a raw i18n key', () => {
      render(
        <MascotAdviceCard
          summary={summaryOf({ totalWords: 3 })}
          streak={streakOf({ currentStreak: 2, lastStudiedDate: '2026-10-06' })}
        />,
      );
      expect(screen.getByText('Mẹo nhỏ từ Snapy')).toBeTruthy();
      expect(screen.queryByText(/progressUx\./)).toBeNull();
    });
  });

  describe('loading is not zero', () => {
    it('quick overview renders a skeleton, not zeros, while loading', () => {
      render(<QuickOverviewRow isLoading />);
      expect(screen.queryByText('0')).toBeNull();
      expect(screen.queryByText('Từ đã lưu')).toBeNull();
    });

    it('"Từ đã lưu" counts the learner\'s own words, not the system collections they study', () => {
      render(
        <QuickOverviewRow
          summary={summaryOf({ totalWords: 40, savedWords: 6 })}
          streak={streakOf({ currentStreak: 1 })}
        />,
      );
      expect(screen.getByText('6')).toBeTruthy();
      expect(screen.queryByText('40')).toBeNull();
    });

    it('keeps the successful metrics when only one request fails', () => {
      const view = render(<QuickOverviewRow streak={streakOf({ currentStreak: 5 })} />);
      expect(screen.getByText('5')).toBeTruthy();
      expect(screen.getAllByText('–')).toHaveLength(2);

      view.rerender(
        <QuickOverviewRow summary={summaryOf({ savedWords: 42, completedQuizCount: 3 })} />,
      );
      expect(screen.getByText('42')).toBeTruthy();
      expect(screen.getByText('3')).toBeTruthy();
      expect(screen.getAllByText('–')).toHaveLength(1);
    });

    it('labels older library totals separately from personal saved words', () => {
      render(<QuickOverviewRow summary={summaryOf({ totalWords: 80 })} streak={streakOf()} />);
      expect(screen.getByText('Từ trong kho học')).toBeTruthy();
      expect(screen.queryByText('Từ đã lưu')).toBeNull();
    });
  });

  describe('streak semantics', () => {
    it('baseline 1 without study history still prompts the learner to study', () => {
      render(<StreakStatsCard streak={streakOf({ currentStreak: 1 })} />);
      expect(screen.getByText('Chuỗi ngày học')).toBeTruthy();
      expect(
        screen.getByText('Làm quiz, ôn thẻ hoặc lưu từ đã quét hôm nay để duy trì chuỗi học tập.'),
      ).toBeTruthy();
    });

    it('active streak shows the record and a dd/MM/yyyy last-study date, not the current streak again', () => {
      render(
        <StreakStatsCard
          streak={streakOf({ currentStreak: 3, longestStreak: 9, lastStudiedDate: '2026-10-06' })}
        />,
      );
      expect(screen.queryByText('3 ngày học liên tiếp')).toBeNull();
      expect(screen.getByText('Kỷ lục: 9 ngày')).toBeTruthy();
      expect(screen.getByText('Học gần nhất: 06/10/2026')).toBeTruthy();
    });

    // streak_freeze.md PD-SF-07: units held, and a use in the last week, are said on the card.
    it('shows Streak Freeze units held and a recent use', () => {
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      render(
        <StreakStatsCard
          streak={streakOf({
            currentStreak: 3,
            longestStreak: 9,
            lastStudiedDate: yesterday,
            freezeCount: 1,
            lastFrozenDate: yesterday,
          })}
        />,
      );
      expect(screen.getByText('Đóng băng chuỗi: còn 1, tự dùng khi bạn lỡ một ngày')).toBeTruthy();
      expect(
        screen.getByText(
          `Đóng băng chuỗi đã giữ chuỗi ngày ${yesterday.split('-').reverse().join('/')}`,
        ),
      ).toBeTruthy();
    });

    it('says nothing about Streak Freeze without units or a recent use', () => {
      render(
        <StreakStatsCard
          streak={streakOf({
            currentStreak: 3,
            longestStreak: 9,
            lastStudiedDate: '2026-10-06',
            freezeCount: 0,
            lastFrozenDate: '2026-09-01',
          })}
        />,
      );
      expect(screen.queryByText(/Đóng băng chuỗi/)).toBeNull();
    });
  });

  describe('level states', () => {
    it('normal level', () => {
      render(
        <LevelOverviewCard
          xpOverview={{
            totalXp: 0,
            level: { levelNumber: 1, title: 'Tập sự', minXp: 0, nextLevelXp: 100, progress: 0 },
            recentEvents: [],
          }}
        />,
      );
      expect(screen.getByText('Cấp 1 · Tập sự')).toBeTruthy();
      expect(screen.getByText('Tổng XP: 0')).toBeTruthy();
      expect(screen.getByText('Còn 100 XP lên cấp 2')).toBeTruthy();
    });

    it('max level', () => {
      render(
        <LevelOverviewCard
          xpOverview={{
            totalXp: 5000,
            level: {
              levelNumber: 50,
              title: 'Huyền thoại',
              minXp: 5000,
              nextLevelXp: null,
              progress: 1,
            },
            recentEvents: [],
          }}
        />,
      );
      expect(screen.getByText('Cấp 50 · Huyền thoại')).toBeTruthy();
      expect(screen.getByText('Bạn đã đạt cấp cao nhất hiện có.')).toBeTruthy();
      expect(screen.queryByText(/Còn.*XP/)).toBeNull();
    });

    it('level=null shows XP only and never invents a level', () => {
      render(<LevelOverviewCard xpOverview={{ totalXp: 45, level: null, recentEvents: [] }} />);
      expect(screen.getByText('45 XP')).toBeTruthy();
      expect(screen.getByText('Tích lũy XP khi làm quiz và ôn thẻ.')).toBeTruthy();
      expect(screen.queryByText(/Cấp \d/)).toBeNull();
      expect(screen.queryByText(/Tập sự/)).toBeNull();
    });

    it('a level without a title is still that level, not "no level"', () => {
      render(
        <LevelOverviewCard
          xpOverview={{
            totalXp: 150,
            level: { levelNumber: 2, title: null, minXp: 100, nextLevelXp: 300, progress: 0.25 },
            recentEvents: [],
          }}
        />,
      );
      expect(screen.getByText('Cấp 2')).toBeTruthy();
    });

    it('level=null still opens the XP history', () => {
      render(<LevelOverviewCard xpOverview={{ totalXp: 45, level: null, recentEvents: [] }} />);
      expect(screen.getByLabelText('Xem lịch sử XP')).toBeTruthy();
    });

    it('loading renders a skeleton, not 0 XP', () => {
      render(<LevelOverviewCard isLoading />);
      expect(screen.queryByText(/XP/)).toBeNull();
    });
  });

  describe('activity history', () => {
    it('empty range renders the empty state and no bars', () => {
      mockHistory([{ periodStart: '2026-10-01', eventCount: 0, activeDays: 0 }]);
      render(<ActivityHistoryChart />);
      expect(screen.getByText('Chưa có hoạt động trong khoảng này')).toBeTruthy();
      expect(
        screen.getByText('Các lượt ôn, quiz và hoạt động học sẽ xuất hiện tại đây.'),
      ).toBeTruthy();
      expect(screen.queryByTestId('history-bucket-2026-10-01')).toBeNull();
    });

    it('total and range describe only the visible bars, not the whole backend range', () => {
      // 10 daily buckets from the backend; the DAY view shows the last 7 (10-04 … 10-10).
      mockHistory(
        Array.from({ length: 10 }, (_, i) => ({
          periodStart: `2026-10-${String(i + 1).padStart(2, '0')}`,
          eventCount: i < 3 ? 100 : 1,
          activeDays: 1,
        })),
      );
      render(<ActivityHistoryChart />);
      expect(useProgressHistory).toHaveBeenLastCalledWith('DAY', '2026-10-04', '2026-10-10');
      expect(screen.getByText('7 hoạt động trong khoảng này')).toBeTruthy();
      expect(screen.getByTestId('history-range').props.children).toBe('04/10 – 10/10/2026');
      expect(screen.queryByTestId('history-bucket-2026-10-03')).toBeNull();
      expect(screen.getByTestId('history-bucket-2026-10-04')).toBeTruthy();
    });

    it('the learner picks a range length and steps back and forward through history', () => {
      mockHistory([{ periodStart: '2026-10-10', eventCount: 1, activeDays: 1 }]);
      render(<ActivityHistoryChart />);
      expect(screen.getByLabelText('Khoảng sau').props.accessibilityState).toMatchObject({
        disabled: true,
      });

      fireEvent.press(screen.getByText('30 ngày'));
      expect(useProgressHistory).toHaveBeenLastCalledWith('DAY', '2026-09-11', '2026-10-10');

      fireEvent.press(screen.getByLabelText('Khoảng trước'));
      expect(useProgressHistory).toHaveBeenLastCalledWith('DAY', '2026-08-12', '2026-09-10');
      expect(screen.getByTestId('history-range').props.children).toBe('12/08 – 10/09/2026');

      fireEvent.press(screen.getByLabelText('Khoảng sau'));
      expect(useProgressHistory).toHaveBeenLastCalledWith('DAY', '2026-09-11', '2026-10-10');

      fireEvent.press(screen.getByText('12 tháng'));
      expect(useProgressHistory).toHaveBeenLastCalledWith('MONTH', '2025-11-01', '2026-10-10');
    });

    it('history windows align to the backend buckets and never pass today', () => {
      const { historyWindow, formatRange } = jest.requireActual('../utils');
      // 2026-12-03 is a Thursday.
      expect(historyWindow({ period: 'DAY', count: 7 }, 0, '2026-12-03')).toEqual({
        from: '2026-11-27',
        to: '2026-12-03',
      });
      expect(historyWindow({ period: 'DAY', count: 7 }, 1, '2026-12-03')).toEqual({
        from: '2026-11-20',
        to: '2026-11-26',
      });
      expect(historyWindow({ period: 'WEEK', count: 12 }, 0, '2026-12-03')).toEqual({
        from: '2026-09-14',
        to: '2026-12-03',
      });
      expect(historyWindow({ period: 'WEEK', count: 12 }, 1, '2026-12-03')).toEqual({
        from: '2026-06-22',
        to: '2026-09-13',
      });
      expect(historyWindow({ period: 'MONTH', count: 12 }, 0, '2026-12-03')).toEqual({
        from: '2026-01-01',
        to: '2026-12-03',
      });
      expect(historyWindow({ period: 'MONTH', count: 12 }, 1, '2026-12-03')).toEqual({
        from: '2025-01-01',
        to: '2025-12-31',
      });
      expect(historyWindow({ period: 'MONTH', count: 12 }, 0, '2026-03-31')).toEqual({
        from: '2025-04-01',
        to: '2026-03-31',
      });
      expect(formatRange('2025-12-30', '2026-01-05')).toBe('30/12/2025 – 05/01/2026');
    });

    it('activity only outside the visible window is an empty state, not a silent total', () => {
      mockHistory(
        Array.from({ length: 10 }, (_, i) => ({
          periodStart: `2026-10-${String(i + 1).padStart(2, '0')}`,
          eventCount: i === 0 ? 5 : 0,
          activeDays: i === 0 ? 1 : 0,
        })),
      );
      render(<ActivityHistoryChart />);
      expect(screen.getByText('Chưa có hoạt động trong khoảng này')).toBeTruthy();
    });

    it('selecting a bar shows its detail', () => {
      mockHistory([
        { periodStart: '2026-10-01', eventCount: 3, activeDays: 1 },
        { periodStart: '2026-10-02', eventCount: 8, activeDays: 1 },
      ]);
      render(<ActivityHistoryChart />);
      expect(screen.getByText('11 hoạt động trong khoảng này')).toBeTruthy();
      fireEvent.press(screen.getByTestId('history-bucket-2026-10-02'));
      expect(screen.getByText('02/10/2026 · 8 hoạt động · 1 ngày học')).toBeTruthy();
    });

    it('describes a partial month through the last date in the window', () => {
      mockHistory([{ periodStart: '2026-10-01', eventCount: 12, activeDays: 4 }]);
      render(<ActivityHistoryChart />);
      fireEvent.press(screen.getByText('12 tháng'));
      fireEvent.press(screen.getByTestId('history-bucket-2026-10-01'));
      expect(screen.getByText('01/10 – 10/10/2026 · 12 hoạt động · 4 ngày học')).toBeTruthy();
    });

    it('selected detail follows a refetch instead of keeping the old bucket', () => {
      mockHistory([{ periodStart: '2026-10-02', eventCount: 2, activeDays: 1 }]);
      const view = render(<ActivityHistoryChart />);
      fireEvent.press(screen.getByTestId('history-bucket-2026-10-02'));
      expect(screen.getByText('02/10/2026 · 2 hoạt động · 1 ngày học')).toBeTruthy();

      mockHistory([{ periodStart: '2026-10-02', eventCount: 3, activeDays: 1 }]);
      view.rerender(<ActivityHistoryChart />);
      expect(screen.getByText('02/10/2026 · 3 hoạt động · 1 ngày học')).toBeTruthy();
      expect(screen.queryByText('02/10/2026 · 2 hoạt động · 1 ngày học')).toBeNull();
    });

    it('error shows retry, not the empty state', () => {
      jest.mocked(useProgressHistory).mockReturnValue({
        data: undefined,
        isLoading: false,
        isError: true,
        refetch: jest.fn(),
      } as unknown as ReturnType<typeof useProgressHistory>);
      render(<ActivityHistoryChart />);
      expect(screen.getByText('Chưa tải được lịch sử.')).toBeTruthy();
      expect(screen.getByText('Thử lại')).toBeTruthy();
      expect(screen.queryByText('Chưa có hoạt động trong khoảng này')).toBeNull();
    });
  });
});
