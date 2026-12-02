import type { WordSuggestionResponse } from './types';
import { useRouter } from 'expo-router';
import * as React from 'react';
import {
  ActivityIndicator,
  Keyboard,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { Button, FocusAwareStatusBar, Pressable, SafeAreaView, ScreenHeader, Text, useSurface } from '@/components/ui';
import {
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  SearchIcon,
  TrashIcon,
} from '@/components/ui/icons';
import { translate } from '@/lib/i18n/utils';
import { getItem, setItem } from '@/lib/storage';
import { useWordSuggestions } from './api';

const RECENT_SEARCHES_STORAGE_KEY = 'lookup_recent_searches';
const MAX_RECENT_SEARCHES = 10;
// A new learner has searched nothing yet: no made-up "recent" words (UX audit #7).
const DEFAULT_RECENT_SEARCHES: string[] = [];

export function LookupScreen() {
  const router = useRouter();
  const surface = useSurface();
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');

  // 1. Debounce query 250ms
  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);

    return () => clearTimeout(handler);
  }, [query]);

  // 2. Load recent searches from MMKV (max 10)
  const [recentSearches, setRecentSearches] = React.useState<string[]>(() => {
    const saved = getItem<string[]>(RECENT_SEARCHES_STORAGE_KEY);
    return saved ?? DEFAULT_RECENT_SEARCHES;
  });

  const saveRecentSearches = React.useCallback((searches: string[]) => {
    const limited = searches.slice(0, MAX_RECENT_SEARCHES);
    setRecentSearches(limited);
    setItem(RECENT_SEARCHES_STORAGE_KEY, limited);
  }, []);

  const addToRecentSearches = React.useCallback((word: string) => {
    const trimmed = word.trim();
    if (!trimmed)
      return;

    const nextSearches = [
      trimmed,
      ...recentSearches.filter(s => s.toLowerCase() !== trimmed.toLowerCase()),
    ].slice(0, MAX_RECENT_SEARCHES);

    saveRecentSearches(nextSearches);
  }, [recentSearches, saveRecentSearches]);

  // 3. Query word suggestions from API
  const { data: suggestionsData, isLoading: isSuggestionsLoading } = useWordSuggestions({
    q: debouncedQuery,
    size: 10,
  });

  const suggestions: WordSuggestionResponse[] = suggestionsData?.data ?? [];
  const isSearching = query.trim().length > 0;

  const handleSearchSubmit = React.useCallback(() => {
    const trimmed = query.trim();
    if (!trimmed)
      return;

    addToRecentSearches(trimmed);
    Keyboard.dismiss();
    router.push({
      pathname: '/word-detail',
      params: { word: trimmed },
    });
  }, [addToRecentSearches, query, router]);

  const handleSelectWord = React.useCallback((word: string, id?: string | number) => {
    addToRecentSearches(word);
    Keyboard.dismiss();
    router.push({
      pathname: '/word-detail',
      params: {
        ...(id !== undefined && id !== null ? { id: String(id) } : {}),
        word,
      },
    });
  }, [addToRecentSearches, router]);

  const handleClearRecent = React.useCallback(() => {
    saveRecentSearches([]);
  }, [saveRecentSearches]);

  const handleClearQuery = React.useCallback(() => {
    setQuery('');
  }, []);

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={{ flex: 1 }} className="flex-1 bg-background">
      <FocusAwareStatusBar />

      {/* Screen Header */}
      <ScreenHeader title={translate('lookup.title')} onBack={() => router.back()} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
      >
        <ScrollView
          className="flex-1 px-4 pt-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Button tx="my_words.title" variant="white" className="mb-4" onPress={() => router.push('/my-words')} />
          {/* Search Input Bar */}
          <View className="flex-row items-center rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface px-4 py-2.5">
            {isSuggestionsLoading ? (
              <ActivityIndicator size="small" color={surface.action} />
            ) : (
              <SearchIcon color={surface.textMuted} width={20} height={20} />
            )}

            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearchSubmit}
              placeholder={translate('lookup.search_placeholder')}
              placeholderTextColor={surface.textMuted}
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={translate('lookup.search_placeholder')}
              className="mx-3 flex-1 py-1 font-inter text-sm font-medium text-foreground"
            />

            {query.length > 0 && (
              <Pressable
                onPress={handleClearQuery}
                accessibilityRole="button"
                accessibilityLabel={translate('lookup.clear')}
                hitSlop={10}
                className="size-7 items-center justify-center rounded-full bg-surface-raised active:bg-pressed"
              >
                <CloseIcon color={surface.textMuted} width={14} height={14} />
              </Pressable>
            )}
          </View>

          {/* Body Content: Autocomplete Suggestions OR Recent Searches */}
          {isSearching ? (
            <View className="mt-5">
              <View className="mb-3 px-1">
                <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                  {translate('lookup.suggestions')}
                </Text>
              </View>

              {suggestions.length > 0 ? (
                <View className="gap-2">
                  {suggestions.map(item => (
                    <Pressable
                      key={String(item.id)}
                      onPress={() => handleSelectWord(item.word, item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={item.word}
                      className="flex-row items-center justify-between rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface px-4 py-3 active:bg-pressed"
                    >
                      <View className="flex-row items-center gap-3">
                        <View className="size-7 items-center justify-center rounded-full bg-surface-raised">
                          <SearchIcon color={surface.textMuted} width={14} height={14} />
                        </View>
                        <Text className="font-inter text-sm font-bold text-foreground">
                          {item.word}
                        </Text>
                      </View>
                      <ChevronRightIcon color={surface.textMuted} width={16} height={16} />
                    </Pressable>
                  ))}
                </View>
              ) : (
                !isSuggestionsLoading && (
                  <View className="mt-4 items-center justify-center rounded-2xl border border-line bg-surface py-8">
                    <Text className="font-inter text-xs text-muted-foreground">
                      {translate('lookup.no_suggestions')}
                    </Text>
                  </View>
                )
              )}
            </View>
          ) : (
            /* Recent Searches Section */
            <View className="mt-6">
              {/* Section Header */}
              <View className="flex-row items-center justify-between">
                <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                  {translate('lookup.recent_searches')}
                </Text>

                {recentSearches.length > 0 && (
                  <Pressable
                    onPress={handleClearRecent}
                    accessibilityRole="button"
                    accessibilityLabel={translate('lookup.clear')}
                    hitSlop={10}
                    className="min-h-10 flex-row items-center gap-1 px-1 active:opacity-60"
                  >
                    <TrashIcon color={surface.textMuted} width={15} height={15} />
                    <Text className="font-inter text-xs font-semibold text-muted-foreground">
                      {translate('lookup.clear')}
                    </Text>
                  </Pressable>
                )}
              </View>

              {/* Chips (Max 10) */}
              {recentSearches.length > 0 ? (
                <View className="mt-3 flex-row flex-wrap gap-2.5">
                  {recentSearches.map(item => (
                    <Pressable
                      key={item}
                      onPress={() => handleSelectWord(item)}
                      accessibilityRole="button"
                      accessibilityLabel={item}
                      className="min-h-11 flex-row items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 active:bg-pressed"
                    >
                      <ClockIcon color={surface.textMuted} width={15} height={15} />
                      <Text className="font-inter text-sm font-semibold text-foreground">
                        {item}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View className="mt-6 items-center justify-center py-6">
                  <Text className="font-inter text-xs text-muted-foreground">
                    {translate('lookup.no_recent')}
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default LookupScreen;
