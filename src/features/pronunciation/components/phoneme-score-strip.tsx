import type { PhonemeScoreDto, WordResultDto } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui';

export function scoreTone(score: number) {
  if (score >= 85) {
    return {
      chip: 'border-emerald-300/80 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/15',
      text: 'text-emerald-800 dark:text-emerald-200',
      scoreText: 'text-emerald-600 dark:text-emerald-400',
      accentHex: '#059669',
      accentDarkHex: '#34D399',
    };
  }
  if (score >= 70) {
    return {
      chip: 'border-amber-300/80 bg-amber-50/80 dark:border-amber-500/30 dark:bg-amber-500/15',
      text: 'text-amber-800 dark:text-amber-200',
      scoreText: 'text-amber-500 dark:text-amber-400',
      accentHex: '#D97706',
      accentDarkHex: '#FBBF24',
    };
  }
  return {
    chip: 'border-rose-300/80 bg-rose-50/80 dark:border-rose-500/30 dark:bg-rose-500/15',
    text: 'text-rose-800 dark:text-rose-200',
    scoreText: 'text-rose-500 dark:text-rose-400',
    accentHex: '#E11D48',
    accentDarkHex: '#FB7185',
  };
}

function cleanGlyph(phoneme: string): string {
  return phoneme.replace(/^\/+|\/+$/g, '').trim();
}

type Props = {
  phonemes: PhonemeScoreDto[];
  words?: WordResultDto[];
};

/**
 * Renders IPA phonemes merged into a single Anki-style transcription string (`/ɪmpruv mənt/`)
 * colored inline by accuracy tier.
 */
export function PhonemeScoreStrip({ phonemes, words }: Props) {
  const wordGroups: PhonemeScoreDto[][] = React.useMemo(() => {
    const withPhonemes = (words ?? [])
      .map(w => w.phonemes ?? [])
      .filter(list => list.length > 0);
    if (withPhonemes.length > 0)
      return withPhonemes;
    return phonemes.length > 0 ? [phonemes] : [];
  }, [words, phonemes]);

  if (wordGroups.length === 0)
    return null;

  const flatPhonemes = wordGroups.flat();
  const a11ySummary = flatPhonemes
    .map(p => `${cleanGlyph(p.phoneme)} ${p.accuracyScore}%`)
    .join(', ');

  return (
    <View
      accessible
      accessibilityLabel={a11ySummary}
      className="mt-3.5 items-center rounded-2xl bg-surface-raised px-4 py-3"
    >
      <Text className="text-center font-inter text-2xl font-semibold tracking-wide text-neutral-400 dark:text-neutral-500">
        /
        {wordGroups.map((group, wordIdx) => (
          <React.Fragment key={`w-${wordIdx}`}>
            {wordIdx > 0 ? ' ' : null}
            {group.map((item, phIdx) => {
              const tone = scoreTone(item.accuracyScore);
              const glyph = cleanGlyph(item.phoneme);
              if (!glyph)
                return null;
              return (
                <Text key={`p-${wordIdx}-${phIdx}`} className={tone.scoreText}>
                  {glyph}
                </Text>
              );
            })}
          </React.Fragment>
        ))}
        /
      </Text>
    </View>
  );
}
