import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import i18n from '@/lib/i18n';
import { QuizExitModal } from '../components/quiz-exit-modal';

const mockCancel = jest.fn();
jest.mock('../api/quiz-api', () => ({
  useCancelQuiz: () => ({ mutate: mockCancel, isPending: false }),
}));
jest.mock('../hooks/use-expired-session-handler', () => ({
  useExpiredSessionHandler: () => () => false,
}));

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});
beforeEach(() => mockCancel.mockReset());

function open() {
  const exited = jest.fn();
  const closed = jest.fn();
  render(<QuizExitModal quizId={17} visible onClose={closed} onExited={exited} />);
  return { exited, closed };
}

it('leaves a resumable session without cancelling it', () => {
  const { exited } = open();
  fireEvent.press(screen.getByRole('button', { name: 'Lưu và thoát' }));
  expect(mockCancel).not.toHaveBeenCalled();
  expect(exited).toHaveBeenCalledTimes(1);
});

it('waits for server confirmation after an unsuccessful cancellation', () => {
  const { exited } = open();
  fireEvent.press(screen.getByRole('button', { name: 'Hủy bài' }));
  expect(exited).not.toHaveBeenCalled();
  act(() => mockCancel.mock.calls[0][1].onError(new Error('offline')));
  expect(exited).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: i18n.t('quiz.retry_cancel') }));
  expect(mockCancel.mock.calls[1][0]).toEqual({ quizId: 17 });
  act(() => mockCancel.mock.calls[1][1].onSuccess());
  expect(exited).toHaveBeenCalledTimes(1);
});

it('returns to the same question when the learner keeps playing', () => {
  const { closed, exited } = open();
  fireEvent.press(screen.getByRole('button', { name: i18n.t('quiz.keep_playing') }));
  expect(closed).toHaveBeenCalledTimes(1);
  expect(exited).not.toHaveBeenCalled();
  expect(mockCancel).not.toHaveBeenCalled();
});
