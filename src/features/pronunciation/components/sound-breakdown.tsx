import type { PhonemeScoreDto, PronunciationAssessResponse, WordResultDto } from '../types';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';
import { scoreTone } from './phoneme-score-strip';

const errorKeys = {
  omission: 'pronunciation.omission',
  insertion: 'pronunciation.insertion',
  mispronunciation: 'pronunciation.mispronunciation',
  unexpectedbreak: 'pronunciation.unexpected_break',
  missingbreak: 'pronunciation.missing_break',
  monotone: 'pronunciation.monotone',
} as const;

function ipa(sound: string) {
  return '/' + sound.trim().replace(/^\/+|\/+$/g, '') + '/';
}

function hasDetails(p: PhonemeScoreDto) {
  return p.durationMs != null || p.offsetMs != null || !!p.candidates?.length;
}

function SoundRow({ word }: { word: WordResultDto }) {
  const [selected, setSelected] = React.useState<number | null>(null);
  const phones = word.phonemes ?? [];
  const active = selected == null ? null : phones[selected];
  const error = word.errorType?.toLowerCase();
  const key = errorKeys[error as keyof typeof errorKeys];

  return (
    <View className="gap-2 border-t border-line py-3">
      {!!word.word && (
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="shrink font-nunito text-base font-extrabold text-mascot-navy dark:text-white">
            {word.word}
          </Text>
          {key && (
            <Text className="text-xs font-semibold text-rose-800 dark:text-rose-200">
              {translate(key)}
            </Text>
          )}
          {error !== 'omission' && Number.isFinite(word.accuracyScore) && (
            <Text
              className={`ml-auto font-nunito text-base font-black tabular-nums ${scoreTone(word.accuracyScore).text}`}
            >{`${word.accuracyScore}%`}</Text>
          )}
        </View>
      )}
      {phones.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {phones.map((p, index) => {
            const tone = scoreTone(p.accuracyScore);
            const symbol = ipa(p.phoneme);
            const label = `${symbol} ${p.accuracyScore}%`;
            const detailed = hasDetails(p);
            const expanded = index === selected;
            return (
              <Pressable
                key={index}
                accessible
                accessibilityRole={detailed ? 'button' : 'text'}
                accessibilityState={detailed ? { expanded } : undefined}
                accessibilityLabel={label}
                disabled={!detailed}
                onPress={() => setSelected(expanded ? null : index)}
                className={`min-h-[60px] min-w-[54px] items-center justify-center rounded-xl border px-2 py-1.5 ${tone.chip}`}
              >
                <Text
                  className={`text-lg font-semibold ${tone.text} ${expanded ? 'underline' : ''}`}
                >
                  {symbol}
                </Text>
                <Text
                  className={`font-nunito text-sm font-black tabular-nums ${tone.text}`}
                >{`${p.accuracyScore}%`}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {active && (
        <View className="gap-1 rounded-xl bg-surface-raised p-3">
          <Text className="text-sm font-semibold text-mascot-navy dark:text-white">
            {[
              `${ipa(active.phoneme)} ${active.accuracyScore}%`,
              active.offsetMs != null &&
                `${translate('pronunciation.start')} ${active.offsetMs} ms`,
              active.durationMs != null &&
                `${translate('pronunciation.duration')} ${active.durationMs} ms`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {!!active.candidates?.length && (
            <>
              <Text className="text-xs text-neutral-600 dark:text-neutral-300">
                {translate('pronunciation.candidates')}
              </Text>
              <Text className="text-sm text-mascot-navy dark:text-white">
                {active.candidates.map(c => `${ipa(c.phoneme)} ${c.score}`).join('   ·   ')}
              </Text>
            </>
          )}
        </View>
      )}
      {!!word.syllables?.length && (
        <Text className="text-sm text-neutral-600 dark:text-neutral-300">
          {translate('pronunciation.syllables') +
            '   ' +
            word.syllables.map(s => `${ipa(s.syllable)} ${s.accuracyScore}%`).join('  ·  ')}
        </Text>
      )}
    </View>
  );
}

export function SoundBreakdown({ result }: { result: PronunciationAssessResponse }) {
  const words = result.words ?? [];
  const grouped = words.some(w => w.phonemes?.length);
  const fallback = !grouped && result.phonemes?.length ? result.phonemes : [];
  const details = [
    result.pronScore !== result.displayScore &&
      result.pronScore > 0 &&
      `${translate('pronunciation.overall')} ${result.pronScore}%`,
    result.prosodyScore != null && `${translate('pronunciation.prosody')} ${result.prosodyScore}%`,
    result.durationMs != null &&
      `${translate('pronunciation.duration')} ${result.durationMs / 1000} s`,
    result.snr != null && `${translate('pronunciation.snr')} ${result.snr.toFixed(1)} dB`,
  ].filter(Boolean);
  return (
    <View className="mt-4">
      <Text
        accessibilityRole="header"
        className="font-nunito text-lg font-black text-mascot-navy dark:text-white"
      >
        {translate('pronunciation.phoneme_breakdown')}
      </Text>
      {(words.some(w => w.phonemes?.some(hasDetails)) || fallback.some(hasDetails)) && (
        <Text className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          {translate('pronunciation.sound_hint')}
        </Text>
      )}
      <View className="mt-2">
        {words.map((word, i) => (
          <SoundRow key={i} word={word} />
        ))}
        {fallback.length > 0 && (
          <SoundRow word={{ word: '', phonemes: fallback, accuracyScore: 0, errorType: 'None' }} />
        )}
        {!grouped && !fallback.length && (
          <Text className="mb-3 text-sm text-neutral-600 dark:text-neutral-300">
            {translate('pronunciation.no_sounds')}
          </Text>
        )}
      </View>
      {!!result.displayText && (
        <Text className="border-t border-line pt-3 text-sm text-neutral-700 dark:text-neutral-200">
          {translate('pronunciation.heard') + '  “' + result.displayText + '”'}
        </Text>
      )}
      {details.length > 0 && (
        <Text className="mt-2 text-xs/5 text-neutral-600 dark:text-neutral-300">
          {details.join('   ·   ')}
        </Text>
      )}
    </View>
  );
}
