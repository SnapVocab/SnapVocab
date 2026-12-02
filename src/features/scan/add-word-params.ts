import type { SaveDestination } from '@/features/learn/save-destination';

type Extra = { word?: string; wordId?: string; scanRequestId?: string };

/** Route params of the add-word form for a word going into `target`. */
export function addWordParams(target: SaveDestination, { word, wordId, scanRequestId }: Extra) {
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
