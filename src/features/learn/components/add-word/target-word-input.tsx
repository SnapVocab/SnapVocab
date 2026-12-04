import type { WordSuggestionResponse } from '@/features/lookup/types';
import * as React from 'react';
import { ActivityIndicator, Keyboard, View } from 'react-native';
import { Input, Pressable, Text } from '@/components/ui';
import { SearchIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { useWordSuggestions } from '@/features/lookup/api';
import { translate } from '@/lib/i18n';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** A dictionary word was picked (or looked up): fill the rest of the card from it. */
  onPick: (word: string, wordId?: number) => void;
  isLookupLoading?: boolean;
};

const MAX_SUGGESTIONS = 5;

/** Whatever the learner typed, compared the way the dictionary suggestion is. */
function same(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/**
 * The card's TARGET_WORD field: dictionary suggestions while typing, and picking one fills
 * meaning, IPA and
 * examples, so a word added from the Learn tab is not typed in by hand field by field.
 */
export function TargetWordInput({ label, value, onChange, error, onPick, isLookupLoading }: Props) {
  const surface = useSurface();
  const [focused, setFocused] = React.useState(false);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const handler = setTimeout(() => setQuery(value.trim()), 250);
    return () => clearTimeout(handler);
  }, [value]);

  const suggestions = useWordSuggestions({ q: query, size: MAX_SUGGESTIONS });
  const items: WordSuggestionResponse[] = (suggestions.data?.data ?? []).slice(0, MAX_SUGGESTIONS);
  const open = focused && query.length > 0 && !(picked && same(picked, value)) && items.length > 0;

  const pick = (word: string, wordId?: number) => {
    // Close the keyboard so the learner sees the card that was just filled in.
    Keyboard.dismiss();
    setPicked(word);
    onChange(word);
    onPick(word, wordId);
  };

  return (
    <View className="mb-4">
      <Input
        label={label}
        placeholder={translate('learn.add_word.target_placeholder')}
        value={value}
        onChangeText={(text) => {
          onChange(text);
          if (picked && !same(picked, text))
            setPicked(null);
        }}
        onFocus={() => setFocused(true)}
        // Delay so a tap on a suggestion lands before the list closes.
        onBlur={() => setTimeout(() => setFocused(false), 150)}
        onSubmitEditing={() => value.trim() && pick(value.trim())}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        error={error}
        testID="add-word-target"
        rightIcon={(
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translate('learn.add_word.lookup_button')}
            disabled={!value.trim() || isLookupLoading}
            hitSlop={8}
            onPress={() => pick(value.trim())}
            testID="add-word-lookup"
            className="size-9 items-center justify-center rounded-xl bg-primary-50 active:bg-primary-100 dark:bg-primary-900/40"
          >
            {isLookupLoading
              ? <ActivityIndicator size="small" color={surface.action} />
              : <SearchIcon width={18} height={18} color={surface.action} />}
          </Pressable>
        )}
      />
      {open && (
        <View className="-mt-1 overflow-hidden rounded-2xl border border-line bg-surface" testID="add-word-suggestions">
          {items.map((item, index) => (
            <Pressable
              key={String(item.id)}
              accessibilityRole="button"
              onPress={() => pick(item.word, Number(item.id) || undefined)}
              testID={`add-word-suggestion-${index}`}
              className={`min-h-12 flex-row items-center gap-3 px-4 py-2.5 active:bg-pressed ${index > 0 ? 'border-t border-line' : ''}`}
            >
              <SearchIcon width={16} height={16} color={surface.textMuted} />
              <Text className="flex-1 font-nunito text-base font-bold" style={{ color: surface.text }}>{item.word}</Text>
              <Text className="text-xs font-semibold" style={{ color: surface.action }}>{translate('learn.add_word.suggestion_fill')}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {!open && !error && (
        <Text className="mt-1.5 px-1 text-xs" style={{ color: surface.textMuted }}>{translate('learn.add_word.target_hint')}</Text>
      )}
    </View>
  );
}
