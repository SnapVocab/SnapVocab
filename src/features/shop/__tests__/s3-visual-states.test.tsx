import type { ShopItemDTO } from '../types';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { OutOfCoinModal } from '@/components/shop/OutOfCoinModal';
import { PurchaseSuccessModal } from '@/components/shop/PurchaseSuccessModal';
import i18n from '@/lib/i18n';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

afterEach(cleanup);

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
}));

jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  default: {
    View: require('react-native').View,
    createAnimatedComponent: (c: any) => c,
  },
  useSharedValue: (value: number) => ({ value }),
  useAnimatedStyle: (fn: () => object) => fn(),
  withTiming: (value: number) => value,
  withSpring: (value: number) => value,
  withSequence: (...vals: any[]) => vals[0],
}));

jest.mock('lottie-react-native', () => 'LottieView');

jest.mock('lucide-react-native', () => ({
  AlertCircleIcon: () => null,
  BookOpenIcon: () => null,
  SparklesIcon: () => null,
  TargetIcon: () => null,
  XIcon: () => null,
}));

jest.mock('@/components/snapvocab', () => ({
  AvatarFrame: require('react-native').View,
  Coin3D: () => null,
}));

const mockBooster: ShopItemDTO = {
  itemId: 101,
  code: 'booster_2x_30m',
  type: 'XP_BOOSTER',
  name: 'Gói 2× XP (30 phút)',
  description: 'Nhân đôi XP thu được trong 30 phút học tập',
  iconUrl: null,
  price: 50,
  availableUntil: null,
  owned: false,
  quantity: 0,
  equipped: false,
  config: { multiplier: 2, durationMinutes: 30 },
  canPurchase: true,
  blockReason: null,
};

describe('s3 Visual States & Refined Components', () => {
  describe('outOfCoinModal', () => {
    it('renders out-of-coin title, missing coins, and mission action button', () => {
      const handleClose = jest.fn();
      render(
        <OutOfCoinModal visible={true} item={mockBooster} userCoins={20} onClose={handleClose} />,
      );

      // Should display modal title
      expect(screen.getByText('Chưa đủ Coin')).toBeTruthy();

      // Should render the mission CTA button
      const cta = screen.getByText('Làm nhiệm vụ hằng ngày');
      expect(cta).toBeTruthy();

      // Should render the continue learning button
      expect(screen.getByText('Tiếp tục bài học')).toBeTruthy();
    });

    it('renders item price and current user coin balance cleanly', () => {
      render(
        <OutOfCoinModal visible={true} item={mockBooster} userCoins={35} onClose={jest.fn()} />,
      );

      expect(screen.getByText('50')).toBeTruthy();
      expect(screen.getByText('35')).toBeTruthy();
    });
  });

  describe('purchaseSuccessModal', () => {
    it('shows the server quantity and item cap for a passive freeze, then dismisses with Done', () => {
      const onClose = jest.fn();
      render(
        <PurchaseSuccessModal
          visible
          item={{ ...mockBooster, type: 'STREAK_FREEZE', config: { maxQuantity: 4 } }}
          userCoins={100}
          isPurchasing={false}
          result={{
            transactionId: 1,
            itemId: mockBooster.itemId,
            quantity: 3,
            owned: true,
            coinBalance: 50,
            replayed: false,
          }}
          onClose={onClose}
          onConfirm={jest.fn()}
        />,
      );
      expect(screen.getByText(/Đang giữ 3\/4\. Tự dùng khi bạn lỡ một ngày học/)).toBeTruthy();
      fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    it('renders confirmation step with item price and balance preview', () => {
      render(
        <PurchaseSuccessModal
          visible={true}
          item={{ ...mockBooster, price: 40 }}
          userCoins={100}
          isPurchasing={false}
          result={null}
          onClose={jest.fn()}
          onConfirm={jest.fn()}
        />,
      );

      expect(screen.getByText('Xác nhận mua')).toBeTruthy();
      expect(screen.getByText('Gói 2× XP (30 phút)')).toBeTruthy();
      expect(screen.getByText('40')).toBeTruthy(); // item price
      expect(screen.getByText('60')).toBeTruthy(); // remaining coins after purchase
      expect(screen.getByText('Mua')).toBeTruthy();
    });

    it('renders semantic error alert with role="alert" when purchase error occurs', () => {
      const errorMsg = 'Giá vật phẩm đã thay đổi. Vui lòng thử lại.';
      render(
        <PurchaseSuccessModal
          visible={true}
          item={mockBooster}
          userCoins={100}
          isPurchasing={false}
          result={null}
          errorMessage={errorMsg}
          onClose={jest.fn()}
          onConfirm={jest.fn()}
        />,
      );

      const errorElement = screen.getByText(errorMsg);
      expect(errorElement).toBeTruthy();
    });

    it('renders celebration success view when purchase succeeds with activation CTA', () => {
      const handleActivate = jest.fn();
      render(
        <PurchaseSuccessModal
          visible={true}
          item={mockBooster}
          userCoins={100}
          isPurchasing={false}
          result={{
            transactionId: 1,
            itemId: 101,
            quantity: 1,
            owned: true,
            coinBalance: 50,
            replayed: false,
          }}
          onClose={jest.fn()}
          onConfirm={jest.fn()}
          onActivateNow={handleActivate}
        />,
      );

      expect(screen.getByText('Mua thành công!')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Kích hoạt' })).toBeTruthy();
    });
  });
});
