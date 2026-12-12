import type { BottomSheetBackdropProps, BottomSheetModal } from '@gorhom/bottom-sheet';
import type { QuizAvailableTopic } from '../api/quiz-api';
import { BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as React from 'react';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, Text, useSurface } from '@/components/ui';
import { AppBottomSheetModal } from '@/components/ui/app-bottom-sheet-modal';
import { BookIcon, CheckCircleIcon, CloseIcon, SearchIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';
import { cn } from '@/lib/utils';

type Props = {
  bottomSheetRef: React.RefObject<BottomSheetModal | null>;
  selectedTopicId?: number;
  topics: QuizAvailableTopic[];
  isLoading?: boolean;
  minimumWords?: number;
  onSelectTopic: (topic: QuizAvailableTopic) => void;
};

export function TopicSelectBottomSheet({
  bottomSheetRef,
  selectedTopicId,
  topics,
  isLoading,
  minimumWords,
  onSelectTopic,
}: Props) {
  const insets = useSafeAreaInsets();
  const surface = useSurface();
  const [searchQuery, setSearchQuery] = useState('');

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    [],
  );

  const handleClose = () => {
    bottomSheetRef.current?.dismiss();
  };

  const handleSelect = (topic: QuizAvailableTopic) => {
    onSelectTopic(topic);
    handleClose();
  };

  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) {
      return topics;
    }
    const q = searchQuery.toLowerCase().trim();
    return topics.filter(
      t =>
        t.name.toLowerCase().includes(q) ||
        (t.translation && t.translation.toLowerCase().includes(q)) ||
        (t.collectionName && t.collectionName.toLowerCase().includes(q)) ||
        (t.parentName && t.parentName.toLowerCase().includes(q)),
    );
  }, [topics, searchQuery]);

  return (
    <AppBottomSheetModal
      ref={bottomSheetRef}
      snapPoints={['60%', '88%']}
      enableDynamicSizing={false}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={{ backgroundColor: surface.border, width: 36, height: 4 }}
      backgroundStyle={{
        backgroundColor: surface.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
    >
      <View style={{ flex: 1, backgroundColor: surface.surface }}>
        <View className="border-b px-5 pt-1 pb-3" style={{ borderBottomColor: surface.border }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="font-nunito text-[18px] font-extrabold text-mascot-navy dark:text-white">
                {translate('quiz.topic')}
              </Text>
              <Text className="font-inter text-[12px] font-medium text-neutral-500 dark:text-neutral-400">
                {translate('quiz.topic_hint')}
              </Text>
            </View>
            <Pressable
              onPress={handleClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={translate('scan.close')}
              className="size-10 items-center justify-center rounded-full bg-surface-raised active:bg-pressed"
            >
              <CloseIcon size={16} color={surface.textMuted} />
            </Pressable>
          </View>

          {/* Search bar */}
          <View className="mt-3.5 flex-row items-center rounded-xl border border-line bg-surface-raised px-3 py-2">
            <SearchIcon size={18} color={surface.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={translate('quiz.search_topic_placeholder')}
              placeholderTextColor={surface.textMuted}
              className="ml-2 flex-1 p-0 font-inter text-[13.5px] text-foreground"
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={translate('lookup.clear')}
              >
                <CloseIcon size={14} color={surface.textMuted} />
              </Pressable>
            )}
          </View>
        </View>

        <BottomSheetScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: Math.max(insets.bottom, 24) + 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          {isLoading ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color={surface.action} />
              <Text className="mt-3 font-inter text-[13px] font-medium text-muted-foreground">
                {translate('quiz.topics_loading')}
              </Text>
            </View>
          ) : filteredTopics.length === 0 ? (
            <View className="items-center justify-center py-12">
              <View className="size-14 items-center justify-center rounded-2xl border border-line bg-surface-raised">
                <BookIcon size={26} color={surface.textMuted} />
              </View>
              <Text className="mt-3 text-center font-nunito text-[16px] font-extrabold text-mascot-navy dark:text-white">
                {searchQuery.trim()
                  ? translate('quiz.no_topic_match')
                  : translate('quiz.no_topics')}
              </Text>
              <Text className="mt-1 px-4 text-center font-inter text-[12.5px] font-medium text-muted-foreground">
                {searchQuery.trim()
                  ? translate('quiz.try_another_search')
                  : translate('quiz.no_topics_hint')}
              </Text>
            </View>
          ) : (
            <View className="gap-2.5">
              {filteredTopics.map(topic => {
                const isSelected = topic.id === selectedTopicId;
                const tooSmall =
                  minimumWords !== undefined &&
                  topic.wordCount !== undefined &&
                  topic.wordCount < minimumWords;
                const countLabel =
                  minimumWords !== undefined && topic.wordCount !== undefined
                    ? translate('quiz.topic_word_count', { count: topic.wordCount })
                    : '';
                const minimumLabel = tooSmall
                  ? translate('quiz.topic_minimum', { count: minimumWords })
                  : '';
                return (
                  <Pressable
                    key={topic.id}
                    onPress={() => handleSelect(topic)}
                    accessibilityRole="radio"
                    disabled={tooSmall}
                    accessibilityLabel={[topic.name, countLabel, minimumLabel]
                      .filter(Boolean)
                      .join(', ')}
                    accessibilityState={{ checked: isSelected, disabled: tooSmall }}
                    className={cn(
                      'flex-row items-center justify-between rounded-2xl border-2 border-b-4 p-3.5 active:translate-y-px',
                      isSelected
                        ? 'border-primary-500 border-b-primary-600 bg-primary-50/70 dark:border-[#7FA35E] dark:border-b-[#557044] dark:bg-primary-500/15'
                        : 'border-line border-b-edge bg-surface active:bg-pressed',
                    )}
                  >
                    <View className="flex-1 flex-row items-center gap-3 pr-2">
                      <View className="flex-1">
                        <Text
                          className={cn(
                            'mb-0.5 font-nunito text-[15px] font-extrabold',
                            isSelected
                              ? 'text-primary-800 dark:text-primary-200'
                              : 'text-mascot-navy dark:text-white',
                          )}
                          numberOfLines={2}
                        >
                          {topic.name}
                        </Text>
                        {!!countLabel && (
                          <Text className="font-inter text-[12px] text-muted-foreground">
                            {[countLabel, minimumLabel].filter(Boolean).join(' · ')}
                          </Text>
                        )}
                        <View className="items-start gap-1">
                          <View className="shrink rounded-md bg-surface-raised px-1.5 py-0.5">
                            <Text
                              className="font-inter text-[11px] font-medium text-neutral-600 dark:text-neutral-300"
                              numberOfLines={2}
                            >
                              {topic.parentName
                                ? `${topic.collectionName} › ${topic.parentName}`
                                : topic.collectionName}
                            </Text>
                          </View>
                          {topic.translation && (
                            <Text
                              className="font-inter text-[11.5px] font-medium text-muted-foreground"
                              numberOfLines={2}
                            >
                              · {topic.translation}
                            </Text>
                          )}
                        </View>
                      </View>
                    </View>

                    <View className="size-6 shrink-0 items-center justify-center">
                      {isSelected ? (
                        <View className="size-6 items-center justify-center rounded-full bg-brand">
                          <CheckCircleIcon size={14} color={surface.onBrand} />
                        </View>
                      ) : (
                        <View className="size-5 rounded-full border-2 border-edge" />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </BottomSheetScrollView>
      </View>
    </AppBottomSheetModal>
  );
}
