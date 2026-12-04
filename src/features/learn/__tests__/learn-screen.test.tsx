import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { LearnScreen } from '../learn-screen';

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush, navigate: mockNavigate }) }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/components/ui', () => ({
  View: require('react-native').View,
  Text: require('react-native').Text,
  Pressable: require('react-native').Pressable,
  FocusAwareStatusBar: () => null,
  useSurface: () => ({
    background: '#F7F8FA',
    headerBg: '#FFFFFF',
    border: '#E2E8F0',
    action: '#326F09',
    textMuted: '#565879',
    isDark: false,
  }),
}));
jest.mock('@/components/ui/icons', () => ({
  ArrowRightIcon: () => null,
  ChevronRightIcon: () => null,
}));
jest.mock('@/lib/i18n', () => ({
  translate: (key: string) => key.split('.').reduce<any>((copy, part) => copy[part], require('@/translations/en.json')),
}));

it('opens collections, quiz, story, and pronunciation from Learn', () => {
  render(<LearnScreen />);
  fireEvent.press(screen.getByRole('link', { name: 'Flashcard session on Home' }));
  expect(mockNavigate).toHaveBeenCalledWith('/');
  fireEvent.press(screen.getByRole('button', { name: 'Collections' }));
  expect(mockPush).toHaveBeenLastCalledWith('/collections');
  fireEvent.press(screen.getByRole('button', { name: 'Quiz' }));
  expect(mockPush).toHaveBeenLastCalledWith('/study/quiz-setup');
  fireEvent.press(screen.getByRole('button', { name: 'AI Story' }));
  expect(mockPush).toHaveBeenLastCalledWith('/story');
  fireEvent.press(screen.getByRole('button', { name: 'Pronunciation Lab' }));
  expect(mockPush).toHaveBeenLastCalledWith('/pronunciation');
});
