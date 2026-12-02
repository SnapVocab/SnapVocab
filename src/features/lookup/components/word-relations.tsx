import type { RelationLookup } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import { Pressable, Text } from '@/components/ui';
import { translate } from '@/lib/i18n/utils';

export type WordRelationsProps = {
  relations?: RelationLookup[];
  onSelectRelation?: (word: string) => void;
};

export function WordRelations({
  relations,
  onSelectRelation,
}: WordRelationsProps) {
  const { synonyms, antonyms, wordFamily } = React.useMemo(() => {
    const syns: RelationLookup[] = [];
    const ants: RelationLookup[] = [];
    const fams: RelationLookup[] = [];

    relations?.forEach((rel) => {
      const type = (rel.relationType || '').toLowerCase();
      if (type.includes('synonym') || type.includes('đồng nghĩa')) {
        syns.push(rel);
      }
      else if (type.includes('antonym') || type.includes('trái nghĩa')) {
        ants.push(rel);
      }
      else {
        fams.push(rel);
      }
    });

    return {
      synonyms: syns,
      antonyms: ants,
      wordFamily: fams,
    };
  }, [relations]);

  const hasRelations
    = synonyms.length > 0 || antonyms.length > 0 || wordFamily.length > 0;

  if (!hasRelations) {
    return null;
  }

  return (
    <View className="mb-6">
      <Text className="mb-3 font-nunito text-base font-black text-mascot-navy dark:text-white">
        {translate('word_detail.related_words')}
      </Text>

      {/* Đồng nghĩa */}
      {synonyms.length > 0 && (
        <View className="mb-3.5">
          <Text className="mb-2 font-inter text-xs font-bold text-neutral-500 dark:text-neutral-400">
            {translate('word_detail.synonyms')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {synonyms.map((rel, i) => (
              <Pressable
                key={`syn-${rel.relatedWord}-${i}`}
                onPress={() => onSelectRelation?.(rel.relatedWord)}
                accessibilityRole="button"
                className="min-h-11 justify-center rounded-2xl border border-line bg-surface px-3.5 py-2 active:bg-pressed"
              >
                <Text className="font-inter text-sm font-semibold text-foreground">
                  {rel.relatedWord}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Trái nghĩa */}
      {antonyms.length > 0 && (
        <View className="mb-3.5">
          <Text className="mb-2 font-inter text-xs font-bold text-neutral-500 dark:text-neutral-400">
            {translate('word_detail.antonyms')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {antonyms.map((rel, i) => (
              <Pressable
                key={`ant-${rel.relatedWord}-${i}`}
                onPress={() => onSelectRelation?.(rel.relatedWord)}
                accessibilityRole="button"
                className="min-h-11 justify-center rounded-2xl border border-line bg-surface px-3.5 py-2 active:bg-pressed"
              >
                <Text className="font-inter text-sm font-semibold text-foreground">
                  {rel.relatedWord}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Từ cùng gốc */}
      {wordFamily.length > 0 && (
        <View className="mb-3.5">
          <Text className="mb-2 font-inter text-xs font-bold text-neutral-500 dark:text-neutral-400">
            {translate('word_detail.word_family')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {wordFamily.map((rel, i) => (
              <Pressable
                key={`fam-${rel.relatedWord}-${i}`}
                onPress={() => onSelectRelation?.(rel.relatedWord)}
                accessibilityRole="button"
                className="min-h-11 justify-center rounded-2xl border border-line bg-surface px-3.5 py-2 active:bg-pressed"
              >
                <Text className="font-inter text-sm font-semibold text-foreground">
                  {rel.relatedWord}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}
