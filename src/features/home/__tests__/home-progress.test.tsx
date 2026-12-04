import type { HomeWidgetDTO, StreakDTO, XpOverviewDTO } from '@/features/progress/types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { useMyWords } from '@/features/my-words/api';
import { ProfileScreen } from '@/features/profile/profile-screen';
import { useHomeWidget, useStreak, useXpOverview } from '@/features/progress/api';
import { useStudyToday } from '@/features/study/api';
import { HomeHeader } from '../components';
import { HomeScreen } from '../home-screen';

// The stored user still carries the raw users.streak_days (5) although the live streak is 0.
const mockUser = { id: 1, email: 'a@b.c', firstName: 'An', streakDays: 5, exp: 120, coin: 30 };
const mockPush = jest.fn();
const mockNavigate = jest.fn();

jest.mock('@/features/progress/api', () => ({
  useHomeWidget: jest.fn(),
  useXpOverview: jest.fn(),
  useStreak: jest.fn(),
  useProgressSummary: jest.fn(),
  useProgressHistory: jest.fn(),
  invalidateProgress: jest.fn(),
}));
jest.mock('@/features/study/api', () => ({ useStudyToday: jest.fn(), invalidateStudy: jest.fn() }));
jest.mock('@/features/my-words/api', () => ({ useMyWords: jest.fn() }));
jest.mock('@/features/auth/use-auth-store', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ user: mockUser }),
  // lib/api/provider subscribes at import time (reached through ProfileScreen -> shop api).
  store: { subscribe: () => () => {} },
}));
jest.mock('@/features/profile/api', () => ({
  useMe: () => ({ data: mockUser, isLoading: false, refetch: jest.fn(), isRefetching: false }),
}));
jest.mock('@/features/badges', () => ({ useBadges: () => ({ data: undefined }), ProfileBadgeStrip: () => null }));
jest.mock('@/features/profile/use-icon-colors', () => ({
  useIconColors: () => new Proxy({}, { get: () => new Proxy({}, { get: () => '#000' }) }),
}));
jest.mock('@react-navigation/native', () => ({ ...jest.requireActual('@react-navigation/native'), useIsFocused: () => true }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, navigate: mockNavigate, back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/features/notifications/api', () => ({
  notificationKeys: { unreadCount: ['notifications', 'unread-count'] },
  useUnreadCount: () => ({ data: undefined }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/components/ui', () => {
  const RN = require('react-native');
  const Text = ({ tx, children, ...props }: { tx?: string; children?: React.ReactNode }) =>
    <RN.Text {...props}>{tx ? tx.split('.').reduce<any>((node, part) => node?.[part], require('@/translations/vi.json')) ?? tx : children}</RN.Text>;
  return {
    Text,
    View: RN.View,
    Pressable: RN.Pressable,
    Image: RN.View,
    SafeAreaView: RN.View,
    Mascot: RN.View,
    UserAvatar: RN.View,
    Button: ({ label, tx, onPress }: { label?: string; tx?: string; onPress: () => void }) => (
      <RN.Pressable accessibilityRole="button" onPress={onPress}><Text tx={tx}>{label}</Text></RN.Pressable>
    ),
    FocusAwareStatusBar: () => null,
    useSurface: () => ({ headerBg: '#FFFFFF' }),
  };
});
jest.mock('@/components/ui/icons', () => new Proxy({}, { get: () => () => null }));
jest.mock('@/components/snapvocab', () => new Proxy({}, { get: () => () => null }));
jest.mock('@/components/Snapy', () => ({ Snapy: () => null }));
// Resolve real Vietnamese copy, so the suite asserts on what the learner reads.
jest.mock('@/lib/i18n', () => ({
  getLanguage: () => 'vi',
  translate: (key: string, args: Record<string, unknown> = {}) => {
    const copy = key.split('.').reduce<any>((node, part) => node?.[part], require('@/translations/vi.json'));
    return typeof copy === 'string'
      ? copy.replace(/\{\{(\w+)\}\}/g, (_: string, n: string) => String(args[n] ?? ''))
      : key;
  },
}));
jest.mock('react-i18next', () => ({
  // @/lib/i18n registers this plugin at import time.
  initReactI18next: { type: '3rdParty', init: () => {} },
  useTranslation: () => ({
    i18n: { language: 'vi' },
    t: (key: string, args: Record<string, unknown> = {}) => {
      const copy = key.split('.').reduce<any>((node, part) => node?.[part], require('@/translations/vi.json'));
      return copy ? copy.replace(/\{\{(\w+)\}\}/g, (_: string, n: string) => String(args[n] ?? '')) : key;
    },
  }),
}));

type QueryState<T> = { data?: T; isLoading?: boolean; isError?: boolean };
function mockQuery<T>(hook: unknown, state: QueryState<T>) {
  const refetch = jest.fn();
  jest.mocked(hook as () => unknown).mockReturnValue({
    isLoading: false,
    isError: false,
    isSuccess: state.data !== undefined && !state.isError,
    refetch,
    ...state,
  });
  return refetch;
}

const widget: HomeWidgetDTO = { totalWords: 8, learnedCount: 0, masteredCount: 0, dueCount: 3, currentStreak: 0 };
const xp: XpOverviewDTO = {
  totalXp: 120,
  level: { levelNumber: 2, title: 'Học viên', minXp: 100, nextLevelXp: 300, progress: 0.1 },
  recentEvents: [],
};
const liveStreak: StreakDTO = { currentStreak: 0, longestStreak: 5, lastStudiedDate: '2026-09-28' };

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('home and profile show only what the backend supports', () => {
  beforeEach(() => {
    mockQuery(useHomeWidget, { data: widget });
    mockQuery(useXpOverview, { data: xp });
    mockQuery(useStreak, { data: liveStreak });
    mockQuery(useStudyToday, { data: { newCount: 7, dueCount: 4, sessionCount: 11, totalWords: 20 } });
    mockQuery(useMyWords, { data: { pages: [{ data: [{ id: 10, word: 'cup' }], meta: { total: 1 } }] } });
    mockPush.mockClear();
    mockNavigate.mockClear();
  });
  afterEach(cleanup);

  it('loaded: separates created cards from all-collection study progress and shows the real level', () => {
    renderWithClient(<HomeScreen />);
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getByText('0 thuần thục')).toBeTruthy();
    expect(screen.getByText('Cấp 2 · Học viên')).toBeTruthy();
    // One source for "hôm nay" (learn_ui.md principle 8): /api/study/today (4), never the widget's dueCount (3).
    expect(screen.getByText('7 thẻ mới')).toBeTruthy();
    expect(screen.getByText('4 cần ôn')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Học 11 thẻ' }));
    expect(mockPush).toHaveBeenCalledWith('/(app)/study/session');
    expect(screen.queryByText(/có 3 từ/)).toBeNull();
    expect(screen.getByText('Nhiệm vụ hàng ngày')).toBeTruthy();
  });

  it('loading: no fake zeros and no success state', () => {
    mockQuery(useHomeWidget, { isLoading: true });
    mockQuery(useXpOverview, { isLoading: true });
    renderWithClient(<HomeScreen />);
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('từ trong kho')).toBeNull();
    expect(screen.queryByText(/\d+ XP/)).toBeNull();
    expect(screen.queryByText(/đã được ôn tập/)).toBeNull();
  });

  it('error: retry instead of zeros or a congratulation', () => {
    mockQuery(useHomeWidget, { isError: true });
    mockQuery(useXpOverview, { isError: true });
    renderWithClient(<HomeScreen />);
    expect(screen.getAllByText('Thử lại')).toHaveLength(2);
    expect(screen.queryByText('từ trong kho')).toBeNull();
    expect(screen.queryByText(/đã được ôn tập/)).toBeNull();
    expect(screen.queryByText(/Cấp \d/)).toBeNull();
  });

  it('level=null never becomes "Cấp 1 · Tập sự"', () => {
    mockQuery(useXpOverview, { data: { totalXp: 45, level: null, recentEvents: [] } });
    renderWithClient(<HomeScreen />);
    expect(screen.getByText('45 XP')).toBeTruthy();
    expect(screen.queryByText(/Cấp \d/)).toBeNull();
    expect(screen.queryByText(/Tập sự/)).toBeNull();
  });

  it('header shows the live streak, not the stored users.streakDays', () => {
    renderWithClient(<HomeHeader />);
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.queryByText('5')).toBeNull();
  });

  it('profile shows the same live streak as header and stats', () => {
    renderWithClient(<ProfileScreen />);
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.queryByText('5')).toBeNull();
  });

  it('header streak is unknown (not 0) while the streak query loads', () => {
    mockQuery(useStreak, { isLoading: true });
    renderWithClient(<HomeHeader />);
    expect(screen.getByText('–')).toBeTruthy();
    expect(screen.queryByText('0')).toBeNull();
  });
  it('does not present studied system cards as a subset of cards created by the user', () => {
    mockQuery(useHomeWidget, { data: { ...widget, totalWords: 0, learnedCount: 60, masteredCount: 12 } });
    renderWithClient(<HomeScreen />);
    expect(screen.getByText('60')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mở thống kê. 60 thẻ đã học từ mọi bộ sưu tập, 12 thuần thục.' })).toBeTruthy();
    expect(screen.getByText('Đã học')).toBeTruthy();
    expect(screen.getByText('12 thuần thục')).toBeTruthy();
    expect(screen.queryByText(/từ trong kho/)).toBeNull();
  });

  it('announces unavailable progress as busy and disables its action while loading', () => {
    mockQuery(useHomeWidget, { isLoading: true });
    renderWithClient(<HomeScreen />);
    expect(screen.getByRole('button', { name: 'Đang tải tiến độ học' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Đang tải tiến độ học' }).props.accessibilityState.busy).toBe(true);
  });

  it('opens the camera or system collections when both libraries are empty', () => {
    mockQuery(useStudyToday, { data: { sessionCount: 0, totalWords: 0 } });
    mockQuery(useMyWords, { data: { pages: [{ data: [], meta: { total: 0 } }] } });
    renderWithClient(<HomeScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Chụp từ đầu tiên' }));
    expect(mockNavigate).toHaveBeenCalledWith('/camera');
    fireEvent.press(screen.getByRole('button', { name: 'Chọn bộ từ có sẵn' }));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(app)/collections', params: { view: 'explore' } });
  });

  it('keeps saved words distinct from study cards', () => {
    mockQuery(useStudyToday, { data: { sessionCount: 0, totalWords: 0 } });
    renderWithClient(<HomeScreen />);
    expect(screen.queryByText('Chụp từ đầu tiên')).toBeNull();
    fireEvent.press(screen.getByText('Chọn từ đã lưu để thêm vào bộ'));
    expect(mockPush).toHaveBeenCalledWith('/my-words');
    fireEvent.press(screen.getByText('cup'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/word-detail', params: { id: '10', word: 'cup' } });
    fireEvent.press(screen.getByText('Tra từ vựng'));
    expect(mockPush).toHaveBeenCalledWith('/lookup');
  });

  it.each([[0, 'Hiện chưa có thẻ đến lượt'], [3, 'Hôm nay đã hết thẻ']])('opens Learn after an empty queue with %s cards studied', (studiedToday, title) => {
    mockQuery(useStudyToday, { data: { sessionCount: 0, totalWords: 8, studiedToday } });
    renderWithClient(<HomeScreen />);
    expect(screen.getByText(String(title))).toBeTruthy();
    fireEvent.press(screen.getByText('Chọn hoạt động'));
    expect(mockNavigate).toHaveBeenCalledWith('/learn');
  });

  it('can start a capped session and retry saved words independently', () => {
    const retryWords = mockQuery(useMyWords, { isError: true });
    mockQuery(useStudyToday, { data: { dueCount: 28, newCount: 4, sessionCount: 20, totalWords: 80 } });
    renderWithClient(<HomeScreen />);
    expect(screen.queryByText(/lưu từ đầu tiên/)).toBeNull();
    fireEvent.press(screen.getByText('Chưa tải được từ đã lưu'));
    expect(retryWords).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByText('Học 20 thẻ'));
    expect(mockPush).toHaveBeenCalledWith('/(app)/study/session');
  });

  it('waits for saved words before offering first capture', () => {
    mockQuery(useStudyToday, { data: { sessionCount: 0, totalWords: 0 } });
    mockQuery(useMyWords, { isLoading: true });
    renderWithClient(<HomeScreen />);
    expect(screen.getByText('Đang tải từ đã lưu…')).toBeTruthy();
    expect(screen.queryByText('Chụp từ đầu tiên')).toBeNull();
    expect(screen.queryByText(/lưu từ đầu tiên/)).toBeNull();
  });

  it('keeps vocabulary and mission shortcuts available if the study request fails', () => {
    const retryStudy = mockQuery(useStudyToday, { isError: true });
    renderWithClient(<HomeScreen />);
    expect(screen.queryByText('Hôm nay đã hết thẻ')).toBeNull();
    fireEvent.press(screen.getByText('Thử lại'));
    expect(retryStudy).toHaveBeenCalledTimes(1);
    fireEvent.press(screen.getByText('Chụp một từ'));
    expect(mockNavigate).toHaveBeenCalledWith('/camera');
    fireEvent.press(screen.getByText('Nhiệm vụ hàng ngày'));
    expect(mockPush).toHaveBeenCalledWith('/missions');
  });

  it('gives avatar, wallet and unavailable streak actions a meaningful accessible name', () => {
    const openProfile = jest.fn();
    const openWallet = jest.fn();
    mockQuery(useStreak, { isLoading: true });
    renderWithClient(<HomeHeader onAvatarPress={openProfile} onCoinPress={openWallet} />);
    fireEvent.press(screen.getByRole('button', { name: 'Mở hồ sơ của bạn' }));
    fireEvent.press(screen.getByRole('button', { name: 'Mở ví. Số xu hiện có: 30' }));
    expect(openProfile).toHaveBeenCalledTimes(1);
    expect(openWallet).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Chưa có dữ liệu chuỗi học/ })).toBeTruthy();
  });
});
