import type { MyWordResponse } from '@/features/lookup/types';
import { ActivityIndicator } from 'react-native';
import { Pressable, showDialog, showErrorMessage, showSuccessMessage, Text, View } from '@/components/ui';
import { BookIcon, MoreVerticalIcon, PlusIcon } from '@/components/ui/icons';
import { useColorMode } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { useSetMyWord } from '../api';

type Props = {
  word: MyWordResponse;
  onOpen: () => void;
  onAdd: () => void;
};

export function PersonalWordRow({ word, onOpen, onAdd }: Props) {
  const dark = useColorMode() === 'dark';
  const mutation = useSetMyWord();
  const options = () => showDialog({ title: word.word, message: translate('my_words.actions_hint'), cancelable: true, buttons: [
    { text: translate('my_words.cancel'), style: 'cancel' },
    {
      text: translate('my_words.remove'),
      style: 'destructive',
      onPress: () => mutation.mutate({ wordId: Number(word.id), saved: false }, {
        onSuccess: () => showSuccessMessage(translate('my_words.removed')),
        onError: () => showErrorMessage(translate('my_words.save_error')),
      }),
    },
  ] });
  return (
    <View className="min-h-20 flex-row items-center gap-1 border-b border-line bg-surface py-2 pr-2 pl-4">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('my_words.open_word', { word: word.word })}
        testID={`my-word-${word.id}`}
        onPress={onOpen}
        onLongPress={options}
        className="min-h-14 flex-1 flex-row items-center gap-3 pr-2 active:opacity-70"
      >
        <View className="size-10 items-center justify-center rounded-xl bg-surface-raised">
          <BookIcon width={20} height={20} color={dark ? '#B5D894' : '#4E7A25'} />
        </View>
        <View className="flex-1">
          <Text numberOfLines={2} className="font-nunito text-xl font-extrabold text-mascot-navy dark:text-white">{word.word}</Text>
          {!!word.meaning && <Text numberOfLines={1} className="text-sm text-neutral-600 dark:text-neutral-300">{word.meaning}</Text>}
          {/* Whether it is already being studied, so the folder button is not pressed twice for nothing. */}
          {!!word.topics?.length && (
            <Text numberOfLines={1} className="mt-0.5 text-xs font-semibold text-primary-700 dark:text-primary-200" testID={`my-word-topics-${word.id}`}>
              {translate('my_words.in_topics', { topics: word.topics.map(topic => topic.topicName).join(', ') })}
            </Text>
          )}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('my_words.add_word_to_collection', { word: word.word })}
        testID={`my-word-add-${word.id}`}
        onPress={onAdd}
        className="h-10 flex-row items-center gap-1 rounded-xl bg-primary-50 px-3 active:bg-primary-100 dark:bg-primary-900/40 dark:active:bg-primary-900/50"
      >
        <PlusIcon width={16} height={16} color={dark ? '#B5D894' : '#4E7A25'} />
        <Text className="text-sm font-bold text-primary-700 dark:text-primary-200" tx="my_words.add_short" />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={translate('my_words.word_options', { word: word.word })}
        accessibilityState={{ disabled: mutation.isPending, busy: mutation.isPending }}
        disabled={mutation.isPending}
        testID={`my-word-options-${word.id}`}
        onPress={options}
        className="size-12 items-center justify-center rounded-xl active:bg-pressed"
      >
        {mutation.isPending
          ? <ActivityIndicator />
          : <MoreVerticalIcon width={22} height={22} color={dark ? '#B5B8C4' : '#565879'} />}
      </Pressable>
    </View>
  );
}
