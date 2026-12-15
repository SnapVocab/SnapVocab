import type { QuizPlayDTO, QuizPlayQuestion } from '../types';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import i18n from '@/lib/i18n';
import { FillBlankQuizView } from '../components/fill-blank-quiz-view';

const mockCheck = jest.fn();
jest.mock('../api/quiz-api', () => ({
  useCheckQuestion: () => ({ mutate: mockCheck, isPending: false }),
}));
jest.mock('../hooks/use-finish-quiz', () => ({ useFinishQuiz: () => ({}) }));
jest.mock('../hooks/use-expired-session-handler', () => ({
  useExpiredSessionHandler: () => jest.fn(),
}));
jest.mock('@/lib/hooks/use-tts', () => ({ useTts: () => ({ speak: jest.fn() }) }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

function open(hint?: QuizPlayQuestion['hint']) {
  const quiz: QuizPlayDTO = {
    quizId: 1,
    status: 'IN_PROGRESS',
    mode: 'FILL_BLANK',
    direction: null,
    topicId: 1,
    topicName: 'Travel',
    requestedCount: 1,
    matchingRounds: [],
    questions: [
      {
        questionId: 10,
        position: 1,
        prompt: 'The _____ sailed.',
        options: [],
        resolved: false,
        outcome: 'UNCOMMITTED',
        hint,
      },
    ],
  };
  render(<FillBlankQuizView quiz={quiz} onExit={jest.fn()} onResync={jest.fn()} />);
}

it('shows the meaning supplied with the question', () => {
  open({ meaning: 'con tàu', pattern: null });
  expect(screen.getByText('Gợi ý nghĩa từ: con tàu')).toBeOnTheScreen();
});

it('shows the spelling clue and accepts an answer without a translation', () => {
  open({ meaning: null, pattern: 's _ _ _' });
  expect(screen.getByText('Gợi ý chữ cái: s _ _ _')).toBeOnTheScreen();
  fireEvent.changeText(screen.getByLabelText(i18n.t('quiz.enter_word')), 'ship');
  fireEvent.press(screen.getByText(i18n.t('quiz.check')));
  expect(mockCheck).toHaveBeenCalledWith(
    expect.objectContaining({ data: { answer: 'ship' } }),
    expect.any(Object),
  );
});

it('keeps the prompt and input available for a response without hints', () => {
  open();
  expect(screen.queryByText(/Gợi ý/)).toBeNull();
  expect(screen.getByText('The _____ sailed.')).toBeOnTheScreen();
  expect(screen.getByLabelText(i18n.t('quiz.enter_word'))).toBeEnabled();
});
