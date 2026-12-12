import type { StoryDTO } from '../types';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { StoryClozePanel } from './story-cloze-panel';

const mockSubmit = jest.fn();
jest.mock('../api', () => ({ useSubmitStoryCloze: () => ({ mutateAsync: mockSubmit }) }));
jest.mock('@/lib/api/error-message', () => ({ apiErrorMessage: () => '' }));
jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));
jest.mock('@/components/ui/icons', () => ({
  CheckCircleIcon: () => null,
  RotateCcwIcon: () => null,
  TrophyIcon: () => null,
}));
jest.mock('@/components/ui', () => {
  const RN = require('react-native');
  return {
    Pressable: RN.Pressable,
    Text: RN.Text,
    showErrorMessage: jest.fn(),
    Button: ({
      label,
      disabled,
      onPress,
    }: {
      label: string;
      disabled?: boolean;
      onPress: () => void;
    }) => (
      <RN.Pressable disabled={disabled} onPress={onPress}>
        <RN.Text>{label}</RN.Text>
      </RN.Pressable>
    ),
  };
});

it.each([0, 1])('submits parenthesized cloze answers starting at index %i', async firstIndex => {
  mockSubmit.mockReset();
  const story: StoryDTO = {
    id: 42,
    title: 'Buổi gặp mặt',
    genre: 'DAILY',
    targetWords: [],
    sentences: [
      {
        index: 1,
        paragraph: 1,
        text: 'Lan chần chừ ([[hesitate]]) rồi kể một câu đùa để xua tan sự ngượng ngùng ([[break the ice]]).',
        blanks: [
          { blankIndex: firstIndex, answer: 'hesitate', displayWord: 'hesitate' },
          { blankIndex: firstIndex + 1, answer: 'break the ice', displayWord: 'break the ice' },
        ],
      },
    ],
    totalBlanks: 2,
    xpAwarded: 0,
    createdAt: '2026-12-12T00:00:00Z',
  };
  mockSubmit.mockResolvedValue({
    storyId: 42,
    correctCount: 2,
    totalBlanks: 2,
    accuracyPercent: 100,
    xpAwardedNow: 0,
    totalXpAwarded: 0,
    bestScore: 100,
    results: [
      { blankIndex: firstIndex, expected: 'hesitate', submitted: 'hesitate', correct: true },
      {
        blankIndex: firstIndex + 1,
        expected: 'break the ice',
        submitted: 'break the ice',
        correct: true,
      },
    ],
  });

  render(<StoryClozePanel story={story} onBackToRead={jest.fn()} />);
  expect(screen.getByText(new RegExp(`${firstIndex} · ____`))).toBeOnTheScreen();
  expect(screen.getByText(new RegExp(`${firstIndex + 1} · ____`))).toBeOnTheScreen();
  fireEvent.press(screen.getByText('hesitate'));
  fireEvent.press(screen.getByText('break the ice'));
  fireEvent.press(screen.getByText('story.check_answers'));

  expect(mockSubmit).toHaveBeenCalledWith({
    storyId: 42,
    data: {
      answers: [
        { blankIndex: firstIndex, value: 'hesitate' },
        { blankIndex: firstIndex + 1, value: 'break the ice' },
      ],
    },
  });
  await waitFor(() => expect(screen.getByText(/✓ break the ice/)).toBeOnTheScreen());
});
