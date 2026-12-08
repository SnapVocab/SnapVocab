import type { PronunciationAssessResponse } from '../types';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as React from 'react';
import { client } from '@/lib/api';
import { pronunciationKeys, useAssessPronunciation } from '../api';

jest.mock('@/lib/api', () => ({ client: jest.fn() }));
const request = jest.mocked(client);

const recording = {
  uri: 'file:///recording.m4a',
  name: 'recording.m4a',
  mimeType: 'audio/mp4',
  referenceText: 'apple',
};
const assessment: PronunciationAssessResponse = {
  recognitionStatus: 'Success',
  displayText: 'apple',
  referenceText: 'apple',
  isSentence: false,
  accuracyScore: 90,
  fluencyScore: 90,
  completenessScore: 100,
  pronScore: 92,
  displayScore: 92,
  errorType: 'None',
  snr: null,
  words: [],
  phonemes: [],
  xpAwarded: 3,
  feedbackVi: '',
};
const cacheKeys = [
  pronunciationKeys.curriculum,
  pronunciationKeys.dailyFocus,
  pronunciationKeys.lessonSets(4),
  pronunciationKeys.lessonItems(4, 0, 10),
  ['progress'],
  ['daily-missions'],
  ['badges'],
  ['gamification', 'xp'],
  ['me'],
];
const queryClient = new QueryClient({
  defaultOptions: { queries: { gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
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
  request.mockReset();
  jest.restoreAllMocks();
});

it('uploads the recording with its lesson and word IDs and refreshes progress after assessment', async () => {
  request.mockResolvedValueOnce({ data: { data: assessment } });
  const append = jest.spyOn(FormData.prototype, 'append');
  const view = renderHook(() => useAssessPronunciation(), { wrapper });

  await act(async () => {
    await expect(
      view.result.current.mutateAsync({ ...recording, wordId: 9, lessonItemId: 13 }),
    ).resolves.toEqual(assessment);
  });
  await waitFor(() => expect(view.result.current.isSuccess).toBe(true));

  expect(request).toHaveBeenCalledWith({
    url: '/api/pronunciation/assess',
    method: 'POST',
    data: expect.any(FormData),
    timeout: 30000,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  expect(append.mock.calls).toEqual([
    ['audio', { uri: recording.uri, name: recording.name, type: recording.mimeType }],
    ['referenceText', 'apple'],
    ['wordId', '9'],
    ['lessonItemId', '13'],
  ]);
  for (const key of cacheKeys) {
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
  }
});

it('omits absent identifiers and keeps cached progress when the service rejects a quick attempt', async () => {
  const error = new Error('Daily attempt limit reached');
  request.mockRejectedValueOnce(error);
  const append = jest.spyOn(FormData.prototype, 'append');
  const view = renderHook(() => useAssessPronunciation(), { wrapper });

  await act(async () => {
    await expect(view.result.current.mutateAsync({ ...recording, wordId: null })).rejects.toBe(
      error,
    );
  });
  await waitFor(() => expect(view.result.current.isError).toBe(true));

  expect(append.mock.calls.map(([field]) => field)).toEqual(['audio', 'referenceText']);
  for (const key of cacheKeys) {
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(false);
  }
});
