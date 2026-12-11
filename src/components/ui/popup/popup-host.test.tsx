import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import i18n from '@/lib/i18n';
import { showErrorMessage, showInfoMessage, showSuccessMessage } from '../utils';
import { PopupHost } from './popup-host';
import { orderButtons, splitMessage, SUCCESS_DURATION } from './popup-rules';
import { showDialog, usePopupStore } from './popup-store';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

beforeEach(() => {
  act(() => usePopupStore.setState({ toast: null, dialogs: [] }));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('message popup', () => {
  it('shows a quick success as a small pop that takes no tap and goes by itself', () => {
    jest.useFakeTimers();
    render(<PopupHost />);
    act(() => showSuccessMessage('Đã thêm vào từ của tôi'));
    expect(screen.getByTestId('popup-pop')).toBeOnTheScreen();
    expect(screen.getByText('Đã thêm vào từ của tôi')).toBeOnTheScreen();
    expect(screen.queryByText('Chạm để đóng')).toBeNull();

    act(() => jest.advanceTimersByTime(SUCCESS_DURATION.pop));
    expect(usePopupStore.getState().toast).toBeNull();
    expect(screen.queryByText('Đã thêm vào từ của tôi')).toBeNull();
  });

  it('ends a whole task with a popup that closes by itself or on a tap', () => {
    jest.useFakeTimers();
    render(<PopupHost />);
    act(() => showSuccessMessage('Đã lưu hồ sơ', { big: true }));
    expect(screen.queryByTestId('popup-pop')).toBeNull();
    expect(screen.getByText('Đã lưu hồ sơ')).toBeOnTheScreen();
    expect(screen.getByText('Chạm để đóng')).toBeOnTheScreen();
    act(() => jest.advanceTimersByTime(SUCCESS_DURATION.popup));
    expect(usePopupStore.getState().toast).toBeNull();

    act(() => showSuccessMessage('Đã đổi mật khẩu', { big: true }));
    fireEvent.press(screen.getByTestId('popup-message'));
    expect(usePopupStore.getState().toast).toBeNull();
  });

  it('keeps an error until "Đóng", with its first sentence as the title', () => {
    jest.useFakeTimers();
    render(<PopupHost />);
    act(() => showErrorMessage('Lưu hồ sơ thất bại. Vui lòng thử lại.'));
    expect(screen.getByText('Lưu hồ sơ thất bại.')).toBeOnTheScreen();
    expect(screen.getByText('Vui lòng thử lại.')).toBeOnTheScreen();

    act(() => jest.advanceTimersByTime(60_000));
    expect(usePopupStore.getState().toast).not.toBeNull();
    fireEvent.press(screen.getByText('Đóng'));
    expect(usePopupStore.getState().toast).toBeNull();
  });

  it('never shows an empty error and closes on a tap outside', () => {
    render(<PopupHost />);
    act(() => showErrorMessage());
    expect(screen.getByText('Đã có lỗi xảy ra.')).toBeOnTheScreen();
    expect(screen.getByText('Bạn thử lại nhé.')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('popup-message-backdrop', { includeHiddenElements: true }));
    expect(usePopupStore.getState().toast).toBeNull();
  });

  it('gives a notice an "OK"', () => {
    render(<PopupHost />);
    act(() =>
      showInfoMessage('Bộ sưu tập chưa có chủ đề nào. Tạo một chủ đề trước rồi thêm từ vào đó.'),
    );
    expect(screen.getByText('Bộ sưu tập chưa có chủ đề nào.')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('OK'));
    expect(usePopupStore.getState().toast).toBeNull();
  });

  it('lets a newer message replace the one on screen', () => {
    render(<PopupHost />);
    act(() => showSuccessMessage('Một'));
    act(() => showErrorMessage('Hai'));
    expect(screen.queryByText('Một')).toBeNull();
    expect(screen.getByText('Hai')).toBeOnTheScreen();
  });

  it('holds an error back while a confirm dialog is open', () => {
    render(<PopupHost />);
    act(() => {
      showDialog({ title: 'Xoá mẫu thẻ?' });
      showErrorMessage('Không xoá được mẹo nhớ.');
    });
    expect(screen.queryByText('Không xoá được mẹo nhớ.')).toBeNull();
    fireEvent.press(screen.getByText('OK'));
    expect(screen.getByText('Không xoá được mẹo nhớ.')).toBeOnTheScreen();
  });

  it('splits a message at its first sentence only', () => {
    expect(splitMessage('Không lưu được. Kiểm tra mạng rồi thử lại.')).toEqual([
      'Không lưu được.',
      'Kiểm tra mạng rồi thử lại.',
    ]);
    expect(splitMessage('Không xoá được mẹo nhớ.')).toEqual(['Không xoá được mẹo nhớ.', undefined]);
    expect(splitMessage('Mật khẩu không khớp')).toEqual(['Mật khẩu không khớp', undefined]);
  });
});

describe('dialog popup', () => {
  const logout = jest.fn();
  const cancel = jest.fn();
  const ask = () =>
    showDialog({
      title: 'Đăng xuất?',
      message: 'Bạn sẽ cần đăng nhập lại.',
      buttons: [
        { text: 'Huỷ', style: 'cancel', onPress: cancel },
        { text: 'Đăng xuất', style: 'destructive', onPress: logout },
      ],
    });

  beforeEach(() => jest.clearAllMocks());

  it('runs the chosen button and closes', () => {
    render(<PopupHost />);
    act(ask);
    expect(screen.getByText('Bạn sẽ cần đăng nhập lại.')).toBeOnTheScreen();
    fireEvent.press(screen.getByText('Đăng xuất'));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();
    expect(usePopupStore.getState().dialogs).toHaveLength(0);
  });

  it('treats a tap outside as the cancel button', () => {
    render(<PopupHost />);
    act(ask);
    fireEvent.press(screen.getByTestId('popup-dialog-backdrop', { includeHiddenElements: true }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(logout).not.toHaveBeenCalled();
  });

  it('stays until a button is picked when there is nothing to cancel', () => {
    const restart = jest.fn();
    render(<PopupHost />);
    act(() =>
      showDialog({
        title: 'Phiên đã hết hạn',
        buttons: [{ text: 'Tạo quiz mới', onPress: restart }],
      }),
    );
    fireEvent.press(screen.getByTestId('popup-dialog-backdrop', { includeHiddenElements: true }));
    expect(usePopupStore.getState().dialogs).toHaveLength(1);
    fireEvent.press(screen.getByText('Tạo quiz mới'));
    expect(restart).toHaveBeenCalledTimes(1);
  });

  it('gives a plain notice a single "OK" that a tap outside also closes', () => {
    render(<PopupHost />);
    act(() => showDialog({ title: 'Đã hết lượt học hôm nay' }));
    expect(screen.getByText('OK')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('popup-dialog-backdrop', { includeHiddenElements: true }));
    expect(usePopupStore.getState().dialogs).toHaveLength(0);
  });

  it('shows dialogs one after another', () => {
    render(<PopupHost />);
    act(() => {
      showDialog({ title: 'Thứ nhất' });
      showDialog({ title: 'Thứ hai' });
    });
    expect(screen.queryByText('Thứ hai')).toBeNull();
    fireEvent.press(screen.getByText('OK'));
    expect(screen.getByText('Thứ hai')).toBeOnTheScreen();
  });

  it('puts the main action first and cancel last', () => {
    const order = orderButtons([
      { text: 'Huỷ', style: 'cancel' },
      { text: 'Tiếp tục bài cũ' },
      { text: 'Tạo bài mới', style: 'destructive' },
    ]).map(({ button, variant }) => [button.text, variant]);
    expect(order).toEqual([
      ['Tiếp tục bài cũ', 'primary'],
      ['Tạo bài mới', 'secondary'],
      ['Huỷ', 'ghost'],
    ]);
    expect(
      orderButtons([
        { text: 'Huỷ', style: 'cancel' },
        { text: 'Xoá', style: 'destructive' },
      ])[0]!.variant,
    ).toBe('danger');
  });
});
