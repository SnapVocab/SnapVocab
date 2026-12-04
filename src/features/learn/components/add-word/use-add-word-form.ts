import type { SchemaAttributeGroupDTO, TopicSchemaDTO } from '@/features/template-builder/types';
import * as React from 'react';
import { client } from '@/lib/api';
import { initializeFormData } from './add-word-helpers';
import { filledFields, prefillLookup, withoutFill } from './lookup-prefill';

/** filled: the card was filled from the dictionary; not_found: the dictionary has no such word. */
export type LookupOutcome = 'filled' | 'not_found' | 'error';

type MultipleFieldChangeParams = {
  groupName: string;
  index: number;
  fieldName: string;
  value: any;
};

export function useAddWordForm(
  topicSchema?: TopicSchemaDTO,
  existingGroups?: Record<string, any>,
  itemId?: number | string,
) {
  const [formData, setFormData] = React.useState<Record<string, any>>(() =>
    initializeFormData(topicSchema),
  );
  const [errors, setErrors] = React.useState<Record<string, any>>({});
  const [isLookingUp, setIsLookingUp] = React.useState(false);
  // What the last dictionary fill wrote, so picking another word replaces it
  // instead of keeping the old meaning.
  const lastFill = React.useRef<Record<string, string>>({});

  const initializedFormKeyRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    if (!topicSchema) {
      return;
    }
    if (itemId !== undefined && !existingGroups) {
      return;
    }

    const formKey = `${topicSchema.topicId}:${itemId ?? 'new'}`;
    if (formKey === initializedFormKeyRef.current) {
      return;
    }
    initializedFormKeyRef.current = formKey;
    setFormData(initializeFormData(topicSchema, existingGroups));
    setErrors({});
  }, [topicSchema, existingGroups, itemId]);

  const handleSingleFieldChange = React.useCallback(
    (groupName: string, fieldName: string, value: any) => {
      setFormData(prev => ({
        ...prev,
        [groupName]: {
          ...(prev[groupName] || {}),
          [fieldName]: value,
        },
      }));

      setErrors((prev) => {
        if (!prev[groupName]?.[fieldName])
          return prev;
        const groupErrors = { ...prev[groupName] };
        delete groupErrors[fieldName];
        return { ...prev, [groupName]: groupErrors };
      });
    },
    [],
  );

  const handleMultipleFieldChange = React.useCallback(
    ({ groupName, index, fieldName, value }: MultipleFieldChangeParams) => {
      setFormData((prev) => {
        const currentList = Array.isArray(prev[groupName]) ? [...prev[groupName]] : [];
        if (!currentList[index]) {
          currentList[index] = {};
        }
        currentList[index] = {
          ...currentList[index],
          [fieldName]: value,
        };
        return {
          ...prev,
          [groupName]: currentList,
        };
      });

      setErrors((prev) => {
        if (!prev[groupName]?.[index]?.[fieldName])
          return prev;
        const groupErrors = { ...(prev[groupName] || {}) };
        const itemErrors = { ...(groupErrors[index] || {}) };
        delete itemErrors[fieldName];
        groupErrors[index] = itemErrors;
        return { ...prev, [groupName]: groupErrors };
      });
    },
    [],
  );

  const handleAddInstance = React.useCallback((group: SchemaAttributeGroupDTO) => {
    setFormData((prev) => {
      const currentList = Array.isArray(prev[group.name]) ? [...prev[group.name]] : [];
      const emptyItem: Record<string, any> = {};
      for (const attr of group.attributes || []) {
        emptyItem[attr.name] = attr.dataType === 'BOOLEAN' ? false : '';
      }
      return {
        ...prev,
        [group.name]: [...currentList, emptyItem],
      };
    });
  }, []);

  const handleRemoveInstance = React.useCallback((groupName: string, index: number) => {
    setFormData((prev) => {
      const currentList = Array.isArray(prev[groupName]) ? [...prev[groupName]] : [];
      currentList.splice(index, 1);
      return {
        ...prev,
        [groupName]: currentList,
      };
    });

    setErrors((prev) => {
      if (!prev[groupName])
        return prev;
      // Removing a row shifts every following index; validate them again on save.
      const next = { ...prev };
      delete next[groupName];
      return next;
    });
  }, []);

  const handleQuickLookup = React.useCallback(
    async (wordText: string, wordId?: number): Promise<LookupOutcome | null> => {
      if (!wordText?.trim() || !topicSchema?.groups)
        return null;

      try {
        setIsLookingUp(true);
        const res = await client.get(wordId ? `/api/words/${wordId}` : '/api/words/lookup', {
          params: wordId ? undefined : { q: wordText.trim() },
        });

        const data = res.data?.data;
        if (!data)
          return 'not_found';

        setFormData((prev) => {
          const base = withoutFill(topicSchema, prev, lastFill.current);
          const next = prefillLookup(topicSchema, base, data);
          lastFill.current = filledFields(topicSchema, base, next);
          return next;
        });
        return 'filled';
      }
      catch (error: any) {
        return error?.response?.status === 404 ? 'not_found' : 'error';
      }
      finally {
        setIsLookingUp(false);
      }
    },
    [topicSchema],
  );

  /** "Lưu & thêm từ khác": an empty form for the same topic. */
  const resetForm = React.useCallback(() => {
    setFormData(initializeFormData(topicSchema));
    setErrors({});
    lastFill.current = {};
  }, [topicSchema]);

  return {
    formData,
    errors,
    setErrors,
    resetForm,
    isLookingUp,
    handleSingleFieldChange,
    handleMultipleFieldChange,
    handleAddInstance,
    handleRemoveInstance,
    handleQuickLookup,
  };
}
