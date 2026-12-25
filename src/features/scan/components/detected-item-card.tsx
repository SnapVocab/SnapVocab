import type { ScanItem } from '../types';
import { ActivityIndicator, Pressable } from 'react-native';
import { Button, showErrorMessage, showSuccessMessage, Text, View } from '@/components/ui';
import { CheckCircleIcon, ChevronRightIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { useSetMyWord } from '@/features/my-words/api';
import { translate } from '@/lib/i18n';
import { primaryIpa, RELIABILITY_COLORS, RELIABILITY_KEYS } from '../display';

/** Where one detected word stands on its way into the learner's topic. */
export type ItemSaveState = 'idle' | 'saving' | 'saved' | 'duplicate' | 'needs_form' | 'error';

type Props = {
  item: ScanItem;
  /** The colour of this item's box on the photo, so the two can be matched. */
  color: string;
  selected: boolean;
  onPress: () => void;
  saveState: ItemSaveState;
  /** One tap: the dictionary entry into the destination topic. */
  onSave: () => void;
  /** Open the editable form with any available dictionary data. */
  onOpenForm: () => void;
};

export function DetectedItemCard({
  item,
  color,
  selected,
  onPress,
  saveState,
  onSave,
  onOpenForm,
}: Props) {
  const surface = useSurface();
  const reliabilityColor = RELIABILITY_COLORS[item.reliability];
  const word = item.word;
  const ipa = primaryIpa(word);
  const title = word?.word ?? item.label;

  return (
    <View
      style={selected ? { borderColor: color } : undefined}
      className="overflow-hidden rounded-2xl border border-line bg-surface"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityHint={translate('scan.result.open_meanings')}
        onPress={onPress}
        testID={`scan-item-${item.label}`}
        className="min-h-12 flex-row items-center gap-3 px-4 py-3 active:bg-pressed"
      >
        <View style={{ backgroundColor: color }} className="size-2.5 rounded-full" />
        <View className="flex-1 gap-1">
          <Text className="font-nunito text-xl font-extrabold text-foreground">{title}</Text>
          {ipa && <Text className="text-sm text-neutral-600 dark:text-neutral-300">{ipa}</Text>}
          <View className="flex-row items-center gap-1.5">
            <View style={{ backgroundColor: reliabilityColor }} className="size-1.5 rounded-full" />
            <Text
              className="text-xs text-neutral-600 dark:text-neutral-300"
              tx={RELIABILITY_KEYS[item.reliability]}
            />
          </View>
          {!word && (
            <Text
              className="text-xs text-neutral-600 dark:text-neutral-300"
              tx="scan.result.not_in_dictionary"
            />
          )}
        </View>
        <ChevronRightIcon width={18} height={18} color={surface.textMuted} />
      </Pressable>
      <View className="gap-1 border-t border-line px-4 pb-2 pt-3">
        {word?.wordId ? (
          <SaveAction
            state={saveState}
            onSave={onSave}
            onOpenForm={onOpenForm}
            label={item.label}
          />
        ) : (
          <Button
            tx="scan.result.fill_manually"
            variant="white"
            onPress={onOpenForm}
            testID={`scan-item-form-${item.label}`}
            className="h-auto min-h-12 py-2.5"
            textClassName="shrink"
          />
        )}
        {word?.wordId ? <MyWordsLink wordId={word.wordId} saved={word.inMyVocabulary} /> : null}
      </View>
    </View>
  );
}

function SaveAction({
  state,
  onSave,
  onOpenForm,
  label,
}: {
  state: ItemSaveState;
  onSave: () => void;
  onOpenForm: () => void;
  label: string;
}) {
  if (state === 'saved' || state === 'duplicate') {
    return (
      <View
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl bg-emerald-50 px-3 dark:bg-emerald-950/40"
        accessibilityLiveRegion="polite"
        testID={`scan-item-state-${label}`}
      >
        <CheckCircleIcon width={18} height={18} color="#059669" />
        <Text
          className="font-nunito text-sm font-black text-emerald-700 dark:text-emerald-300"
          tx={state === 'saved' ? 'scan.result.saved' : 'scan.result.duplicate'}
        />
      </View>
    );
  }
  if (state === 'needs_form') {
    return (
      <View className="gap-1.5">
        <Text
          className="text-xs text-neutral-600 dark:text-neutral-300"
          tx="scan.result.needs_form_hint"
        />
        <Button
          tx="scan.result.fill_manually"
          variant="white"
          onPress={onOpenForm}
          testID={`scan-item-form-${label}`}
          className="h-auto min-h-12 py-2.5"
          textClassName="shrink"
        />
      </View>
    );
  }
  return (
    <View className="gap-1.5">
      {state === 'error' && (
        <Text
          className="text-xs text-danger-600 dark:text-danger-400"
          tx="scan.result.save_error"
        />
      )}
      <Button
        tx={state === 'error' ? 'scan.result.retry_save' : 'scan.result.add_to_topic'}
        variant="white"
        loading={state === 'saving'}
        onPress={onSave}
        testID={`scan-item-save-${label}`}
        className="h-auto min-h-12 py-2.5"
        textClassName="shrink"
      />
      <Button
        tx="scan.result.fill_manually"
        variant="ghost"
        disabled={state === 'saving'}
        onPress={onOpenForm}
        testID={`scan-item-form-${label}`}
        className="h-auto min-h-12 py-2"
        textClassName="shrink"
      />
    </View>
  );
}

/** "Từ của tôi" is a bookmark beside the learning path, so it is a small link, not a second button. */
function MyWordsLink({ wordId, saved }: { wordId: number; saved: boolean }) {
  const mutation = useSetMyWord();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={mutation.isPending}
      hitSlop={6}
      onPress={() =>
        mutation.mutate(
          { wordId, saved: !saved },
          {
            onSuccess: () =>
              showSuccessMessage(translate(saved ? 'my_words.removed' : 'my_words.saved')),
            onError: () => showErrorMessage(translate('my_words.save_error')),
          },
        )
      }
      className="min-h-12 flex-row items-center justify-center gap-2 self-center px-2 active:opacity-70"
    >
      {mutation.isPending && <ActivityIndicator size="small" />}
      <Text
        className="text-xs font-bold text-primary-700 dark:text-primary-200"
        tx={saved ? 'scan.result.my_words_remove' : 'scan.result.my_words_add'}
      />
    </Pressable>
  );
}
