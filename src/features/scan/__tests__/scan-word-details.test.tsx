import type { ScanItem } from '../types';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { DetectedItemCard } from '../components/detected-item-card';
import { ScanWordSheet } from '../components/scan-word-sheet';

jest.mock('@/components/ui/app-bottom-sheet-modal', () => ({
  AppBottomSheetModal: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@gorhom/bottom-sheet');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));
jest.mock('@/lib/i18n/utils', () => ({ translate: (key: string) => key }));
jest.mock('@/components/ui/icons', () => ({ CloseIcon: () => null, ChevronRightIcon: () => null }));
jest.mock('@/components/ui/surface', () => ({ useSurface: () => ({}) }));
jest.mock('@/features/my-words/api', () => ({ useSetMyWord: () => ({}) }));
jest.mock('@/features/lookup/components/word-header', () => ({ WordHeader: () => null }));
jest.mock('@/components/ui', () => {
  const RN = require('react-native');
  return {
    View: RN.View,
    Button: RN.Pressable,
    Text: ({ tx, children }: { tx?: string; children?: React.ReactNode }) => (
      <RN.Text>{tx ?? children}</RN.Text>
    ),
  };
});

const noun = { pos: 'noun', definitionLang: 'vi', subPos: null, example: null, links: null };
const mouse: ScanItem = {
  label: 'mouse',
  score: 1,
  source: 'detector',
  reliability: 'HIGH',
  box: { x1: 0, y1: 0, x2: 100, y2: 100 },
  word: {
    wordId: 1,
    word: 'mouse',
    exists: true,
    inMyVocabulary: false,
    langCode: 'en',
    langName: 'English',
    pronunciations: [],
    meanings: [
      { ...noun, definition: 'Động vật gặm nhấm nhỏ.' },
      { ...noun, definition: 'Thiết bị điều khiển con trỏ.' },
    ],
    translations: [
      { langCode: 'vi', translation: 'con chuột' },
      { langCode: 'vi', translation: 'chuột máy tính' },
    ],
  },
};

it('allows editing a recognized word without triggering quick save', () => {
  const save = jest.fn();
  const edit = jest.fn();
  render(
    <DetectedItemCard
      item={mouse}
      color="#000"
      selected={false}
      onPress={jest.fn()}
      saveState="idle"
      onSave={save}
      onOpenForm={edit}
    />,
  );
  fireEvent.press(screen.getByTestId('scan-item-form-mouse'));
  expect(edit).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  fireEvent.press(screen.getByTestId('scan-item-save-mouse'));
  expect(save).toHaveBeenCalledTimes(1);
});

it('keeps dictionary senses off the result card and opens them together on tap', () => {
  function Result() {
    const [open, setOpen] = React.useState(false);
    return (
      <>
        <DetectedItemCard
          item={mouse}
          color="#000"
          selected={open}
          onPress={() => setOpen(true)}
          saveState="idle"
          onSave={jest.fn()}
          onOpenForm={jest.fn()}
        />
        {open && <ScanWordSheet sheetRef={{ current: null }} item={mouse} />}
      </>
    );
  }

  render(<Result />);
  expect(screen.queryByText('con chuột')).toBeNull();
  expect(screen.queryByText('chuột máy tính')).toBeNull();

  fireEvent.press(screen.getByTestId('scan-item-mouse'));

  expect(screen.getByText('con chuột')).toBeOnTheScreen();
  expect(screen.getByText('chuột máy tính')).toBeOnTheScreen();
  expect(screen.getByText('Động vật gặm nhấm nhỏ.')).toBeOnTheScreen();
  expect(screen.getByText('Thiết bị điều khiển con trỏ.')).toBeOnTheScreen();
});
