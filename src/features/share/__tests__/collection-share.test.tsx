import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { Share } from 'react-native';
import i18n from '@/lib/i18n';
import { CollectionShareView } from '../components/collection-share-view';
import { ImportCollectionScreen } from '../import-collection-screen';

const mockEnable = jest.fn();
const mockUpdate = jest.fn();
const mockDisable = jest.fn();
const mockPreview = jest.fn();
const mockImport = jest.fn();
const mockReplace = jest.fn();
const mockDialog = jest.fn();
const mockSuccess = jest.fn();
const mockError = jest.fn();
let mockStatus: { active: boolean; code: string | null; includeImages: boolean; importCount: number } | undefined;

jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace, back: jest.fn() }) }));
jest.mock('@/lib/api', () => ({ client: jest.fn() }));
const mockCopy = jest.fn();
jest.mock('@/lib/clipboard', () => ({ copyText: (text: string) => mockCopy(text) }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));
jest.mock('@/features/auth/use-auth-store', () => ({
  useAuthStore: (select: (s: unknown) => unknown) => select({ user: { firstName: 'Trọng' } }),
}));
jest.mock('@/components/ui', () => {
  const actual = jest.requireActual('@/components/ui');
  return {
    ...actual,
    FocusAwareStatusBar: () => null,
    showDialog: (...args: unknown[]) => mockDialog(...args),
    showSuccessMessage: (m: string) => mockSuccess(m),
    showErrorMessage: (m: string) => mockError(m),
  };
});
jest.mock('../api', () => ({
  ...jest.requireActual('../api'),
  useShareStatus: () => ({ data: mockStatus, isLoading: false, isError: false, refetch: jest.fn() }),
  useShareSettings: () => ({
    enable: { mutate: mockEnable, isPending: false },
    update: { mutate: mockUpdate, isPending: false },
    disable: { mutate: mockDisable, isPending: false },
  }),
  useSharePreview: () => ({ mutate: mockPreview, isPending: false }),
  useImportShare: () => ({ mutate: mockImport, isPending: false }),
}));

const kitchen = { id: 10, name: 'Body and Health', translation: '', type: 'USER' as const };
const MESSAGE = 'SV-K7QM-4XPA · bộ từ “Body and Health” của Trọng\nNhập mã trong app SnapVocab để học cùng nhé!';
const preview = {
  code: 'SV-K7QM-4XPA',
  collectionName: 'Body and Health',
  ownerName: 'Trọng',
  topicCount: 3,
  cardCount: 42,
  includeImages: false,
  ownCollection: false,
  importedCollectionId: null,
};

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = { active: false, code: null, includeImages: false, importCount: 0 };
});

describe('owner sharing panel', () => {
  it('makes a code with the image choice picked before', () => {
    render(<CollectionShareView collection={kitchen} onBack={jest.fn()} />);
    fireEvent(screen.getByTestId('share-include-images'), 'valueChange', true);
    fireEvent.press(screen.getByTestId('share-create'));
    expect(mockEnable).toHaveBeenCalledWith({ includeImages: true }, expect.any(Object));
  });

  it('shows the active code and sends it with whose collection it is, without a link', () => {
    mockStatus = { active: true, code: 'SV-K7QM-4XPA', includeImages: false, importCount: 2 };
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    render(<CollectionShareView collection={kitchen} onBack={jest.fn()} />);

    expect(screen.getByTestId('share-code')).toHaveTextContent('SV-K7QM-4XPA');
    expect(screen.getByText('2 lượt nhập')).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId('share-send'));
    expect(share).toHaveBeenCalledWith({ message: MESSAGE });
  });

  it('copies the code with one tap', () => {
    mockStatus = { active: true, code: 'SV-K7QM-4XPA', includeImages: false, importCount: 0 };
    render(<CollectionShareView collection={kitchen} onBack={jest.fn()} />);
    fireEvent.press(screen.getByTestId('share-copy'));
    expect(mockCopy).toHaveBeenCalledWith('SV-K7QM-4XPA');
    expect(mockSuccess).toHaveBeenCalledWith('Đã sao chép mã SV-K7QM-4XPA');
  });

  it('changes the image choice of an active code right away', () => {
    mockStatus = { active: true, code: 'SV-K7QM-4XPA', includeImages: false, importCount: 0 };
    render(<CollectionShareView collection={kitchen} onBack={jest.fn()} />);
    fireEvent(screen.getByTestId('share-include-images'), 'valueChange', true);
    expect(mockUpdate).toHaveBeenCalledWith({ includeImages: true }, expect.any(Object));
  });

  it('asks before turning the code off', () => {
    mockStatus = { active: true, code: 'SV-K7QM-4XPA', includeImages: false, importCount: 0 };
    render(<CollectionShareView collection={kitchen} onBack={jest.fn()} />);
    fireEvent.press(screen.getByTestId('share-turn-off'));
    expect(mockDisable).not.toHaveBeenCalled();
    const { buttons } = mockDialog.mock.calls[0][0] as { buttons: { style?: string; onPress?: () => void }[] };
    buttons.find(b => b.style === 'destructive')!.onPress!();
    expect(mockDisable).toHaveBeenCalled();
  });
});

describe('importing a shared collection', () => {
  it('reads the code out of a pasted message, previews and imports it', () => {
    render(<ImportCollectionScreen />);
    fireEvent.changeText(screen.getByTestId('share-import-input'), MESSAGE);
    expect(screen.getByTestId('share-import-detected')).toHaveTextContent('Đã nhận mã SV-K7QM-4XPA');

    fireEvent.press(screen.getByTestId('share-import-lookup'));
    expect(mockPreview).toHaveBeenCalledWith('SV-K7QM-4XPA', expect.any(Object));
    act(() => mockPreview.mock.calls[0][1].onSuccess(preview));
    expect(screen.getByText('Body and Health')).toBeOnTheScreen();
    expect(screen.getByText('của Trọng')).toBeOnTheScreen();

    fireEvent.press(screen.getByTestId('share-import-confirm'));
    expect(mockImport).toHaveBeenCalledWith('SV-K7QM-4XPA', expect.any(Object));
    act(() => mockImport.mock.calls[0][1].onSuccess({ collectionId: 55, collectionName: 'Body and Health', topicCount: 3, cardCount: 42 }));
    expect(mockSuccess).toHaveBeenCalledWith('Đã thêm “Body and Health” vào thư viện');
    expect(mockReplace).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ id: '55' }) }));
  });

  it('keeps the look-up button off until there is a code', () => {
    render(<ImportCollectionScreen />);
    fireEvent.changeText(screen.getByTestId('share-import-input'), 'xin chào');
    expect(screen.getByTestId('share-import-detected')).toHaveTextContent('Chưa thấy mã trong đoạn chữ này.');
    fireEvent.press(screen.getByTestId('share-import-lookup'));
    expect(mockPreview).not.toHaveBeenCalled();
  });

  it('sends a learner who already has the collection to their copy', () => {
    render(<ImportCollectionScreen />);
    fireEvent.changeText(screen.getByTestId('share-import-input'), 'SV-K7QM-4XPA');
    fireEvent.press(screen.getByTestId('share-import-lookup'));
    act(() => mockPreview.mock.calls[0][1].onSuccess({ ...preview, importedCollectionId: 55 }));

    expect(screen.queryByTestId('share-import-confirm')).toBeNull();
    fireEvent.press(screen.getByTestId('share-open-existing'));
    expect(mockReplace).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ id: '55' }) }));
  });

  it('explains an unknown or turned-off code', () => {
    render(<ImportCollectionScreen />);
    fireEvent.changeText(screen.getByTestId('share-import-input'), 'SV-K7QM-4XPA');
    fireEvent.press(screen.getByTestId('share-import-lookup'));
    act(() => mockPreview.mock.calls[0][1].onError({ response: { data: { error: 'SHARE_NOT_FOUND' } } }));
    expect(mockError).toHaveBeenCalledWith('Mã không tồn tại hoặc đã bị tắt.');
  });
});
