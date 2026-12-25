/* eslint-disable max-lines-per-function */
import type { LookupStatusValue } from './components/add-word/use-word-pick';
import { useIsMutating } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from 'react-native';
import {
  BackButton,
  Button,
  FocusAwareStatusBar,
  Pressable,
  SafeAreaView,
  showErrorMessage,
  showSuccessMessage,
  Text,
} from '@/components/ui';
import { AlertTriangleIcon, CheckCircleIcon, InfoIcon } from '@/components/ui/icons';
import { useSchema, useTopicSchema } from '@/features/template-builder/api';
import { selectTemplate } from '@/features/template-builder/select-template';
import { apiErrorMessage } from '@/lib/api/error-message';
import { translate } from '@/lib/i18n';
import { uploadKey } from '@/lib/storage/card-media';
import { useAddTopicItem, useTopicItem, useUpdateTopicItem } from './api';
import {
  AddWordSkeleton,
  buildAddWordPayload,
  MultipleGroupSection,
  SingleGroupSection,
  useAddWordForm,
  validateAddWordForm,
} from './components/add-word';
import { withTemplateRoles } from './components/add-word/lookup-prefill';
import { useUnsavedGuard } from './components/add-word/use-unsaved-guard';
import { useWordPick } from './components/add-word/use-word-pick';
import { rememberSaveDestination, useSavedThroughForm } from './save-destination';

export function AddWordScreen() {
  const router = useRouter();
  const {
    topicId,
    topicName = '',
    collectionId,
    collectionName,
    itemId,
    word,
    wordId,
    activeTemplateId,
    scanRequestId,
  } = useLocalSearchParams<{
    topicId?: string;
    topicName?: string;
    collectionId?: string;
    collectionName?: string;
    itemId?: string;
    /** From a scan result: prefilled and looked up once the schema loads. */
    word?: string;
    wordId?: string;
    activeTemplateId?: string;
    scanRequestId?: string;
  }>();

  const numTopicId = topicId ? Number(topicId) : undefined;
  const numItemId = itemId ? Number(itemId) : undefined;
  const isEditing = numItemId !== undefined;

  const {
    data: rawTopicSchema,
    isLoading: isSchemaLoading,
    isError: isSchemaError,
    refetch: refetchSchema,
  } = useTopicSchema(numTopicId);
  const schemaQuery = useSchema(rawTopicSchema?.schemaId);
  const topicSchema = React.useMemo(() => {
    if (!rawTopicSchema) return undefined;
    const template = selectTemplate(
      schemaQuery.data?.templates,
      rawTopicSchema.activeTemplateId ?? Number(activeTemplateId),
    );
    return withTemplateRoles(rawTopicSchema, template);
  }, [rawTopicSchema, schemaQuery.data, activeTemplateId]);

  const {
    data: topicItem,
    isLoading: isItemLoading,
    isError: isItemError,
    refetch: refetchItem,
  } = useTopicItem(numTopicId, numItemId);
  const { mutate: addTopicItem, isPending: isAdding } = useAddTopicItem();
  const { mutate: updateTopicItem, isPending: isUpdating } = useUpdateTopicItem();
  const uploading = useIsMutating({ mutationKey: uploadKey }) > 0;
  const isSubmitting = isAdding || isUpdating;
  // Only the topic's schema determines whether the form can be used.
  // Template metadata is optional enrichment for dictionary prefilling.
  const isFormLoading = isSchemaLoading || (isEditing && isItemLoading);
  const isFormError = isSchemaError || (isEditing && isItemError);
  const isResolvingPrefill = !!rawTopicSchema?.schemaId && schemaQuery.isPending;
  const canPrefill = !!topicSchema?.groups.some(group =>
    group.attributes.some(
      attribute =>
        attribute.dataType === 'TEXT' &&
        [
          'TARGET_WORD',
          'PHONETIC',
          'PART_OF_SPEECH',
          'DEFINITION',
          'NATIVE_TRANSLATION',
          'EXAMPLE_SENTENCE',
        ].includes(attribute.semanticRole ?? ''),
    ),
  );

  const {
    formData,
    errors,
    setErrors,
    isLookingUp,
    handleSingleFieldChange: changeSingleField,
    handleMultipleFieldChange: changeMultipleField,
    handleAddInstance: addInstance,
    handleRemoveInstance: removeInstance,
    handleQuickLookup,
    resetForm,
  } = useAddWordForm(topicSchema, topicItem?.groups, numItemId);

  // Leaving with the learner's own edits unsaved asks first; a prefill alone is not an edit.
  const guard = useUnsavedGuard(() => router.back());
  const handleSingleFieldChange = guard.touch(changeSingleField);
  const handleMultipleFieldChange = guard.touch(changeMultipleField);
  const handleAddInstance = guard.touch(addInstance);
  const handleRemoveInstance = guard.touch(removeInstance);
  // "Lưu & thêm từ khác" only for a word typed in by hand into a topic.
  const canAddAnother = !isEditing && !word;
  const [addAnother, setAddAnother] = React.useState(false);

  const pick = useWordPick(numTopicId, isEditing, handleQuickLookup);
  const { lookupStatus, pickWord, resetPick } = pick;

  const prefilled = React.useRef(false);
  React.useEffect(() => {
    if (!word || prefilled.current || !canPrefill || isResolvingPrefill) return;
    prefilled.current = true;
    void pickWord(word, wordId ? Number(wordId) : undefined);
  }, [word, wordId, canPrefill, isResolvingPrefill, pickWord]);

  const handleSubmit = (andAddAnother = false) => {
    if (uploading || isSubmitting) return;
    setAddAnother(andAddAnother);
    if (!numTopicId) {
      showErrorMessage(translate('learn.add_word.missing_topic_id'));
      return;
    }

    if (!topicSchema?.groups.length) {
      showErrorMessage(translate('learn.add_word.schema_not_ready'));
      return;
    }

    const { hasError, validationErrors } = validateAddWordForm(topicSchema, formData);
    setErrors(validationErrors);

    if (hasError) {
      showErrorMessage(translate('learn.add_word.validation_failed'));
      return;
    }

    const payload = buildAddWordPayload(topicSchema, formData);

    const mutationCallbacks = {
      onSuccess: () => {
        const done = isEditing ? 'learn.add_word.update_success' : 'learn.add_word.add_success';
        showSuccessMessage(translate(done), { big: true });
        // A scan result waiting behind this form marks its card as saved.
        if (!isEditing && word) useSavedThroughForm.getState().add(word);
        // "Topic gần nhất" (BF-07 step 2): the next save, from any screen, offers this topic first.
        if (!isEditing && numTopicId && collectionId) {
          rememberSaveDestination({
            collectionId: Number(collectionId),
            collectionName: collectionName ?? '',
            topicId: numTopicId,
            topicName,
            activeTemplateId:
              rawTopicSchema?.activeTemplateId ??
              (activeTemplateId ? Number(activeTemplateId) : null),
          });
        }
        if (andAddAnother) {
          setAddAnother(false);
          resetForm();
          resetPick();
          guard.markClean();
          return;
        }
        guard.leave();
      },
      onError: (err: any) => {
        if (err.response?.status === 409 && err.response?.data?.error === 'WORD_ALREADY_IN_TOPIC') {
          showErrorMessage(translate('learn.add_word.duplicate_error', { topic: topicName }));
          return;
        }
        showErrorMessage(
          apiErrorMessage(
            err,
            isEditing ? 'learn.add_word.update_error' : 'learn.add_word.add_error',
          ),
        );
      },
    };

    if (isEditing && numItemId !== undefined) {
      updateTopicItem({ topicId: numTopicId, itemId: numItemId, data: payload }, mutationCallbacks);
    } else {
      addTopicItem({ topicId: numTopicId, data: payload, scanRequestId }, mutationCallbacks);
    }
  };

  const sortedGroups = React.useMemo(() => {
    return [...(topicSchema?.groups || [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
  }, [topicSchema?.groups]);
  const typedWord = targetWordIn(sortedGroups, formData);

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background">
      <FocusAwareStatusBar />

      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-line px-4 pt-1 pb-3">
        <BackButton onPress={() => router.back()} />

        <View className="flex-1 items-center px-2">
          <Text className="text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
            {translate(isEditing ? 'learn.add_word.edit_title' : 'learn.add_word.title')}
          </Text>
          {topicName ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 text-center font-inter text-xs font-semibold text-neutral-400 dark:text-neutral-400"
            >
              {translate('learn.add_word.topic_label', { name: topicName })}
            </Text>
          ) : null}
        </View>

        <View className="size-10" />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFormLoading}
              onRefresh={() => {
                refetchSchema();
                void schemaQuery.refetch();
                if (isEditing) {
                  refetchItem();
                }
              }}
              colors={['#0284C7']}
            />
          }
        >
          {isFormLoading && <AddWordSkeleton />}

          {isFormError && (
            <View className="items-center justify-center py-12">
              <AlertTriangleIcon width={40} height={40} color="#EF4444" />
              <Text className="mt-3 font-nunito text-base font-bold text-red-600">
                {translate('learn.add_word.schema_error')}
              </Text>
              <Pressable
                onPress={() => {
                  refetchSchema();
                  void schemaQuery.refetch();
                  if (isEditing) {
                    refetchItem();
                  }
                }}
                className="mt-4 rounded-xl bg-primary-600 px-4 py-2"
              >
                <Text className="font-nunito text-sm font-bold text-white">
                  {translate('learn.add_word.retry')}
                </Text>
              </Pressable>
            </View>
          )}

          {!isFormLoading && !isFormError && (
            <View pointerEvents={uploading || isSubmitting ? 'none' : 'auto'}>
              {word && (
                <View className="mb-5 gap-3">
                  <Text className="font-nunito text-2xl font-extrabold text-mascot-navy dark:text-white">
                    {word}
                  </Text>
                  {!isResolvingPrefill && !canPrefill && (
                    <Text
                      className="text-sm text-neutral-600 dark:text-neutral-300"
                      tx="my_words.no_mapping"
                    />
                  )}
                  {(canPrefill || isResolvingPrefill) && lookupStatus?.outcome !== 'filled' && (
                    <Button
                      tx="my_words.prefill_retry"
                      variant="white"
                      loading={isLookingUp || isResolvingPrefill}
                      onPress={() => void pickWord(word, wordId ? Number(wordId) : undefined)}
                    />
                  )}
                </View>
              )}
              <LookupStatus pick={pick} topicName={topicName} typedWord={typedWord} />
              {sortedGroups.length === 0 && (
                <Text
                  className="py-6 text-center text-base text-neutral-600 dark:text-neutral-300"
                  tx="my_words.no_schema"
                />
              )}
              {sortedGroups.map(group => {
                if (!group.multiple) {
                  return (
                    <SingleGroupSection
                      key={group.groupId || group.name}
                      group={group}
                      values={formData[group.name] || {}}
                      onChangeField={(fieldName, value) =>
                        handleSingleFieldChange(group.name, fieldName, value)
                      }
                      errors={errors[group.name]}
                      onLookup={isEditing ? undefined : pick.onLookup}
                      isLookupLoading={isLookingUp}
                    />
                  );
                }
                return (
                  <MultipleGroupSection
                    key={group.groupId || group.name}
                    group={group}
                    instances={formData[group.name] || []}
                    onChangeInstanceField={(index, fieldName, value) =>
                      handleMultipleFieldChange({
                        groupName: group.name,
                        index,
                        fieldName,
                        value,
                      })
                    }
                    onAddInstance={() => handleAddInstance(group)}
                    onRemoveInstance={idx => handleRemoveInstance(group.name, idx)}
                    errors={errors[group.name]}
                  />
                );
              })}
            </View>
          )}
        </ScrollView>

        {!isFormLoading && !isFormError && (
          <AddWordFooter
            isEditing={isEditing}
            canAddAnother={canAddAnother}
            submitting={isSubmitting ? (addAnother ? 'next' : 'save') : null}
            disabled={
              uploading || isSubmitting || isFormLoading || isLookingUp || sortedGroups.length === 0
            }
            onSave={() => handleSubmit()}
            onSaveAndNext={() => handleSubmit(true)}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Save, and for a word typed by hand "Lưu & thêm từ khác" (the form resets for the same topic). */
function AddWordFooter({
  isEditing,
  canAddAnother,
  submitting,
  disabled,
  onSave,
  onSaveAndNext,
}: {
  isEditing: boolean;
  canAddAnother: boolean;
  submitting: 'save' | 'next' | null;
  disabled: boolean;
  onSave: () => void;
  onSaveAndNext: () => void;
}) {
  return (
    <View className="gap-2 border-t border-line bg-surface px-4 pt-3 pb-4">
      <Button
        label={translate(
          isEditing ? 'learn.add_word.update_button' : 'learn.add_word.submit_button',
        )}
        loading={submitting === 'save'}
        disabled={disabled}
        onPress={onSave}
        testID="add-word-submit"
      />
      {canAddAnother && (
        <Button
          tx="learn.add_word.save_and_next"
          variant="white"
          loading={submitting === 'next'}
          disabled={disabled}
          onPress={onSaveAndNext}
          testID="add-word-save-next"
        />
      )}
    </View>
  );
}

export default AddWordScreen;

/** The word in the card's TARGET_WORD field, or null when the topic's template binds none. */
type FormGroup = {
  name: string;
  multiple?: boolean;
  attributes: { name: string; semanticRole?: string | null }[];
};

function targetWordIn(groups: FormGroup[], formData: Record<string, any>): string | null {
  const group = groups.find(
    item => !item.multiple && item.attributes.some(attr => attr.semanticRole === 'TARGET_WORD'),
  );
  const attribute = group?.attributes.find(attr => attr.semanticRole === 'TARGET_WORD');
  return group && attribute ? String(formData[group.name]?.[attribute.name] ?? '') : null;
}

/**
 * One line under the header: what the dictionary filled, that it has no such word, or that
 * the topic already has it.
 */
function LookupStatus({
  pick,
  topicName,
  typedWord,
}: {
  pick: { lookupStatus: LookupStatusValue; duplicateWord: string | null };
  topicName: string;
  /** The word in the field now: a line about a word the learner has since typed over is stale. */
  typedWord: string | null;
}) {
  const current = (text: string | null | undefined) =>
    !!text && (typedWord === null || text.trim().toLowerCase() === typedWord.trim().toLowerCase());
  const status = current(pick.lookupStatus?.word) ? pick.lookupStatus : null;
  const duplicateWord = current(pick.duplicateWord) ? pick.duplicateWord : null;
  if (duplicateWord) {
    return (
      <View
        className="mb-4 flex-row items-start gap-2.5 rounded-2xl border border-warning-200 bg-warning-50 p-3 dark:border-warning-500/40 dark:bg-warning-500/15"
        testID="add-word-duplicate"
      >
        <AlertTriangleIcon width={18} height={18} color="#D97706" />
        <Text className="flex-1 text-sm/5 font-semibold text-warning-800 dark:text-warning-200">
          {translate('learn.add_word.duplicate_inline', { word: duplicateWord, topic: topicName })}
        </Text>
      </View>
    );
  }
  if (!status) return null;
  const filled = status.outcome === 'filled';
  const Icon = filled ? CheckCircleIcon : InfoIcon;
  return (
    <View
      className={
        filled
          ? 'mb-4 flex-row items-start gap-2.5 rounded-2xl border border-success-200 bg-success-50 p-3 dark:border-success-500/40 dark:bg-success-500/15'
          : 'mb-4 flex-row items-start gap-2.5 rounded-2xl border border-line bg-surface p-3'
      }
      testID="add-word-lookup-status"
    >
      <Icon width={18} height={18} color={filled ? '#16A34A' : '#0B8FCE'} />
      <Text className="flex-1 text-sm/5 text-neutral-700 dark:text-neutral-200">
        {translate(
          filled
            ? 'learn.add_word.filled_inline'
            : status.outcome === 'not_found'
              ? 'learn.add_word.not_found_inline'
              : 'learn.add_word.lookup_error_inline',
          { word: status.word },
        )}
      </Text>
    </View>
  );
}
