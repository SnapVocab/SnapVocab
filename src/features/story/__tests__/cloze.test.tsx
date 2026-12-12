import type { StorySentenceDTO, SubmitStoryClozeResponse } from '../types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as React from 'react';
import { client } from '@/lib/api';
import { storyKeys, useSubmitStoryCloze } from '../api';
import { buildStoryParagraphs, sanitizeWordList } from '../utils';

jest.mock('@/lib/api', () => ({ client: { post: jest.fn() } }));
const post = jest.mocked(client.post);

it('keeps server blank IDs and numbers fallback blanks across sentences', () => {
  const sentences: StorySentenceDTO[] = [
    {
      index: 1,
      paragraph: 1,
      text: 'An [[apple]].',
      blanks: [{ blankIndex: 4, answer: 'apple', displayWord: 'apple' }],
    },
    { index: 2, paragraph: 1, text: 'A **pear**.', blanks: [] },
    { index: 3, paragraph: 2, text: 'Another [[apple]].', blanks: [] },
  ];

  const { paragraphs, allBlanks } = buildStoryParagraphs(sentences);

  expect(
    paragraphs.map(({ sentences }) => sentences.map(({ sentence }) => sentence.index)),
  ).toEqual([[1, 2], [3]]);
  expect(allBlanks.map(({ blankIndex, answer }) => [blankIndex, answer])).toEqual([
    [4, 'apple'],
    [5, 'pear'],
    [6, 'apple'],
  ]);
  expect(paragraphs[0].sentences[1].segments.map(segment => segment.text)).toEqual([
    'A ',
    'pear',
    '.',
  ]);
});

it('normalizes story words, removes invalid entries and case-insensitive duplicates, and caps the list at twenty', () => {
  const words = [
    'apple',
    'berry',
    'carrot',
    'date',
    'egg',
    'fish',
    'grape',
    'honey',
    'ice',
    'jam',
    'kiwi',
    'lemon',
    'mango',
    'noodles',
    'olive',
    'pear',
    'quinoa',
    'rice',
    'sugar',
    'tea',
  ];
  expect(sanitizeWordList(['  Ice   cream ', 'ice cream', '', '42', ...words])).toEqual([
    'Ice cream',
    ...words.slice(0, 19),
  ]);
});

const cacheKeys = [storyKeys.detail(7), storyKeys.list(), ['progress'], ['me']];
const submission = {
  storyId: 7,
  data: {
    answers: [
      { blankIndex: 4, value: 'apple' },
      { blankIndex: 5, value: '' },
    ],
  },
};
const grade: SubmitStoryClozeResponse = {
  storyId: 7,
  correctCount: 1,
  totalBlanks: 2,
  accuracyPercent: 50,
  xpAwardedNow: 10,
  totalXpAwarded: 10,
  bestScore: 50,
  results: [
    { blankIndex: 4, submitted: 'apple', expected: 'apple', correct: true },
    { blankIndex: 5, submitted: '', expected: 'pear', correct: false },
  ],
};

describe('submitting a story cloze exercise', () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  beforeEach(() => {
    for (const key of cacheKeys) {
      queryClient.setQueryData(key, { previous: true });
    }
  });
  afterEach(() => {
    queryClient.clear();
    post.mockReset();
  });

  it('submits answers by blank ID and refreshes story and reward caches after grading', async () => {
    post.mockResolvedValueOnce({ data: { data: grade } });
    const view = renderHook(() => useSubmitStoryCloze(), { wrapper });

    await act(async () => {
      await expect(view.result.current.mutateAsync(submission)).resolves.toEqual(grade);
    });
    await waitFor(() => expect(view.result.current.isSuccess).toBe(true));

    expect(post).toHaveBeenCalledWith('/api/stories/7/submit', submission.data);
    for (const key of cacheKeys) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
    }
  });

  it('follows the server error and keeps cached progress when grading fails', async () => {
    const error = new Error('Could not grade the exercise');
    post.mockRejectedValueOnce(error);
    const view = renderHook(() => useSubmitStoryCloze(), { wrapper });

    await act(async () => {
      await expect(view.result.current.mutateAsync(submission)).rejects.toBe(error);
    });
    await waitFor(() => expect(view.result.current.isError).toBe(true));

    for (const key of cacheKeys) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(false);
    }
  });
});
