import type { PronunciationAssessResponse } from '../types';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as React from 'react';
import { SoundBreakdown } from '../components/sound-breakdown';

jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));
jest.mock('@/components/ui', () => ({ Text: jest.requireActual('react-native').Text }));

const phones = [
  {
    phoneme: '/p/',
    accuracyScore: 0,
    candidates: [{ phoneme: 'b', score: 82 }],
    durationMs: 60,
    offsetMs: 0,
  },
  { phoneme: 'ɑ', accuracyScore: 76 },
  { phoneme: 'p', accuracyScore: 98 },
];
const result: PronunciationAssessResponse = {
  recognitionStatus: 'Success',
  displayText: 'Pop.',
  referenceText: 'pop up',
  isSentence: true,
  accuracyScore: 62,
  fluencyScore: 70,
  completenessScore: 50,
  pronScore: 60,
  displayScore: 60,
  errorType: 'Omission',
  snr: 16,
  xpAwarded: 0,
  feedbackVi: '',
  prosodyScore: 0,
  words: [
    {
      word: 'pop',
      phonemes: phones,
      accuracyScore: 62,
      errorType: 'None',
      syllables: [{ syllable: 'pɑp', accuracyScore: 62 }],
    },
    { word: 'up', phonemes: [], accuracyScore: 0, errorType: 'Omission' },
  ],
  phonemes: phones,
};

test('keeps repeated sounds in order without duplicating the flat list or scoring skipped words', () => {
  render(<SoundBreakdown result={result} />);
  expect(screen.getAllByText('/p/')).toHaveLength(2);
  expect(screen.getAllByText('0%')).toHaveLength(1);
  expect(screen.getByText('pronunciation.omission')).toBeTruthy();
  expect(screen.getByText(/\/pɑp\/ 62%/)).toBeTruthy();
  expect(screen.getByText(/pronunciation.prosody 0%/)).toBeTruthy();
  const first = screen.getByLabelText('/p/ 0%');
  fireEvent.press(first);
  expect(screen.getByText('/b/ 82')).toBeTruthy();
  expect(screen.getByText(/60 ms/)).toBeTruthy();
  fireEvent.press(first);
  expect(screen.queryByText('/b/ 82')).toBeNull();
});

test('supports flat scores and missing data on older responses', () => {
  const view = render(<SoundBreakdown result={{ ...result, words: [], phonemes: [phones[1]] }} />);
  expect(screen.getByLabelText('/ɑ/ 76%')).toBeTruthy();
  expect(screen.queryByText('pronunciation.sound_hint')).toBeNull();
  view.rerender(<SoundBreakdown result={{ ...result, words: [], phonemes: [] }} />);
  expect(screen.getByText('pronunciation.no_sounds')).toBeTruthy();
});
