import { Bookmark } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import { Pressable, showErrorMessage, showSuccessMessage } from '@/components/ui';
import { useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { useSetMyWord } from './api';

/**
 * The bookmark in the word detail header: filled = in "Từ của tôi". A small toggle there, not two
 * wide buttons between the pronunciation and the meanings, so saving never pushes the word's own
 * information around.
 */
export function SaveWordButton({ wordId, saved }: { wordId: number; saved: boolean }) {
  const mutation = useSetMyWord();
  const surface = useSurface();
  const color = saved ? '#58A700' : surface.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={translate(saved ? 'my_words.remove' : 'my_words.save')}
      accessibilityState={{ selected: saved, busy: mutation.isPending }}
      disabled={mutation.isPending}
      hitSlop={8}
      testID="word-detail-bookmark"
      className={`size-10 items-center justify-center rounded-xl active:bg-pressed ${saved ? 'bg-primary-50 dark:bg-primary-900/40' : ''}`}
      onPress={() => mutation.mutate({ wordId, saved: !saved }, {
        onSuccess: () => showSuccessMessage(translate(saved ? 'my_words.removed' : 'my_words.saved')),
        onError: () => showErrorMessage(translate('my_words.save_error')),
      })}
    >
      {mutation.isPending
        ? <ActivityIndicator size="small" color={color} />
        : <Bookmark size={22} color={color} fill={saved ? color : 'none'} strokeWidth={2.2} />}
    </Pressable>
  );
}
