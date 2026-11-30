import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  View,
} from 'react-native';
import { BackButton, Button, FocusAwareStatusBar, SafeAreaView, Text } from '@/components/ui';
import { SaveWordButton } from '@/features/my-words/save-word-button';
import { PronunciationQuickSheet } from '@/features/pronunciation/components/pronunciation-quick-sheet';
import { translate } from '@/lib/i18n/utils';
import { useWordById, useWordLookup } from './api';
import {
  WordExamples,
  WordHeader,
  WordMeanings,
} from './components';

export function WordDetailScreen() {
  const router = useRouter();
  const pronSheetRef = React.useRef<BottomSheetModal>(null);
  const { id, word: paramWord } = useLocalSearchParams<{
    id?: string;
    word?: string;
  }>();

  // 1. Fetch word detail by ID or English word query
  const byIdQuery = useWordById(id);
  const byWordQuery = useWordLookup(id ? undefined : paramWord);

  const activeQuery = id ? byIdQuery : byWordQuery;
  const { data: wordData, isLoading, isError, refetch } = activeQuery;

  const displayWord = wordData?.word ?? paramWord ?? '';

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1 }} className="flex-1 bg-background">
      <FocusAwareStatusBar />

      {/* Screen Header */}
      <View className="flex-row items-center justify-between border-b border-line bg-surface px-4 py-3">
        <BackButton onPress={() => router.back()} hitSlop={12} />

        <Text className="font-nunito text-lg font-black text-mascot-navy dark:text-white">
          {translate('word_detail.title')}
        </Text>

        <View className="size-10" />
      </View>

      {/* Content Body */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center p-6">
          <ActivityIndicator size="large" color="#65A30D" />
        </View>
      ) : isError || !wordData ? (
        <View className="flex-1 items-center justify-center p-6">
          <Text className="font-inter text-sm font-medium text-neutral-400 dark:text-neutral-400">
            {translate('word_detail.not_found')}
          </Text>
          <Button tx="word_detail.retry" size="sm" fullWidth={false} onPress={() => refetch()} className="mt-4 px-6" />
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-5 pt-5"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-12"
        >
          {/* Word Header (Title, IPA, Audio TTS) */}
          <WordHeader
            word={displayWord}
            pronunciations={wordData.pronunciations}
            onPractice={() => pronSheetRef.current?.present()}
          />
          {wordData.wordId && (
            <View className="mt-5 gap-3">
              <SaveWordButton wordId={wordData.wordId} saved={wordData.inMyVocabulary} />
              <Button tx="my_words.open" variant="white" onPress={() => router.push('/my-words')} />
            </View>
          )}

          {/* A word can exist with no meaning at all (an incomplete dictionary entry): say so, not a blank page. */}
          {!wordData.meanings?.length && (
            <View className="mt-6 items-center rounded-2xl border border-line bg-surface px-5 py-8">
              <Text className="text-center font-nunito text-base font-extrabold text-mascot-navy dark:text-white" tx="word_detail.no_meanings_title" />
              <Text className="mt-1.5 text-center font-inter text-sm text-neutral-500 dark:text-neutral-400" tx="word_detail.no_meanings_body" />
            </View>
          )}

          {/* Meanings by Part of Speech */}
          <WordMeanings meanings={wordData.meanings} />

          {/* Example Sentences */}
          <WordExamples meanings={wordData.meanings} />

        </ScrollView>
      )}

      {wordData && displayWord
        ? (
            <PronunciationQuickSheet
              ref={pronSheetRef}
              target={{
                text: displayWord,
                ipa: wordData.pronunciations?.[0]?.ipa,
                meaningVi: wordData.translations?.[0]?.translation ?? wordData.meanings?.[0]?.definition ?? null,
                itemType: displayWord.includes(' ') ? 'SENTENCE' : 'WORD',
                wordId: wordData.wordId,
              }}
            />
          )
        : null}
    </SafeAreaView>
  );
}

export default WordDetailScreen;
