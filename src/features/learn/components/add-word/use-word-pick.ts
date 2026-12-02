import type { LookupOutcome } from './use-add-word-form';
import * as React from 'react';
import { client } from '@/lib/api';

export type LookupStatusValue = { word: string; outcome: LookupOutcome } | null;

/**
 * Picking the card's word in the add-word form: fill it from the dictionary and, at the same time,
 * ask whether the topic already holds it (AF-07.1), so the learner hears "already in this topic"
 * now, not after filling everything in.
 */
export function useWordPick(
  topicId: number | undefined,
  isEditing: boolean,
  lookup: (word: string, wordId?: number) => Promise<LookupOutcome | null>,
) {
  // The outcome of the last dictionary fill, shown in the form instead of a popup on every pick.
  const [lookupStatus, setLookupStatus] = React.useState<LookupStatusValue>(null);
  const [duplicateWord, setDuplicateWord] = React.useState<string | null>(null);

  const checkDuplicate = React.useCallback(async (text: string) => {
    if (isEditing || !topicId || !text.trim())
      return;
    try {
      const res = await client.get(`/api/topics/${topicId}/items/contains`, { params: { word: text.trim() } });
      setDuplicateWord(res.data?.data?.exists ? text.trim() : null);
    }
    catch {
      setDuplicateWord(null); // an older server without the check: saving still answers 409
    }
  }, [isEditing, topicId]);

  const pickWord = React.useCallback(async (text: string, wordId?: number) => {
    void checkDuplicate(text);
    const outcome = await lookup(text, wordId);
    setLookupStatus(outcome ? { word: text.trim(), outcome } : null);
  }, [checkDuplicate, lookup]);

  /** For the TARGET_WORD field: a suggestion picked or the search button pressed. */
  const onLookup = React.useCallback((text: string, wordId?: number) => {
    void pickWord(text, wordId);
  }, [pickWord]);

  const resetPick = React.useCallback(() => {
    setLookupStatus(null);
    setDuplicateWord(null);
  }, []);

  return { lookupStatus, duplicateWord, pickWord, onLookup, resetPick };
}
