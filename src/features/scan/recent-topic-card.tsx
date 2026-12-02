import type { ApiResponse } from '@/features/auth/api';
import type { SaveDestination } from '@/features/learn/save-destination';
import type { LookupResultDTO } from '@/features/lookup/types';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, showErrorMessage, showSuccessMessage, Text, View } from '@/components/ui';
import { useQuickSaveWord } from '@/features/learn/quick-save';
import { forgetSaveDestination, isDestinationGone } from '@/features/learn/save-destination';
import { client } from '@/lib/api';
import { translate } from '@/lib/i18n';

/** Route params of the add-word form for a word going into `target`. */
export function addWordParams(target: SaveDestination, { word, wordId, scanRequestId }: { word?: string; wordId?: string; scanRequestId?: string }) {
  return {
    topicId: String(target.topicId),
    topicName: target.topicName,
    collectionId: String(target.collectionId),
    collectionName: target.collectionName,
    ...(word ? { word } : {}),
    ...(wordId ? { wordId } : {}),
    ...(target.activeTemplateId ? { activeTemplateId: String(target.activeTemplateId) } : {}),
    ...(scanRequestId ? { scanRequestId } : {}),
  };
}

type Props = {
  recent: SaveDestination;
  word: string;
  wordId: string;
  scanRequestId?: string;
};

/**
 * "Chủ đề lưu gần nhất": one tap saves the word there the way a scan result does, filled from the dictionary and
 * without the form. The form opens only when that topic needs something the dictionary cannot fill.
 */
export function RecentTopicCard({ recent, word, wordId, scanRequestId }: Props) {
  const router = useRouter();
  const quickSave = useQuickSaveWord();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const entry = (await client<ApiResponse<LookupResultDTO>>({ url: `/api/words/${wordId}`, method: 'GET' })).data.data;
      const outcome = await quickSave({ word: entry, destination: recent, scanRequestId });
      if (outcome === 'saved') {
        showSuccessMessage(translate('scan.result.saved_to', { topic: recent.topicName }));
        router.back();
      }
      else if (outcome === 'duplicate') {
        showErrorMessage(translate('learn.add_word.duplicate_error', { topic: recent.topicName }));
      }
      else {
        router.replace({ pathname: '/collections/add-word', params: addWordParams(recent, { word, wordId, scanRequestId }) });
      }
    }
    catch (error) {
      if (isDestinationGone(error)) {
        forgetSaveDestination();
        showErrorMessage(translate('scan.result.destination_gone_pick'));
      }
      else {
        showErrorMessage(translate('scan.result.save_error'));
      }
    }
    finally {
      setSaving(false);
    }
  };

  return (
    <View className="m-4 mb-0 gap-3 rounded-2xl border-2 border-primary-200 bg-primary-50 p-4 dark:border-primary-500/40 dark:bg-primary-900/30" testID="save-recent-topic">
      <View className="gap-0.5">
        <Text className="text-xs font-bold text-primary-700 uppercase dark:text-primary-200" tx="my_words.recent_topic" />
        <Text numberOfLines={2} className="font-nunito text-base font-black text-mascot-navy dark:text-white">
          {[recent.collectionName, recent.topicName].filter(Boolean).join(' › ')}
        </Text>
      </View>
      <Button tx="my_words.save_here" loading={saving} disabled={saving} onPress={() => void save()} testID="save-recent-confirm" />
    </View>
  );
}
