import type { SchemaAttributeDTO } from '@/features/template-builder/types';
import * as React from 'react';
import { View } from 'react-native';
import { Input, Text } from '@/components/ui';
import { Switch } from '@/components/ui/switch';
import { translate } from '@/lib/i18n';
import { MediaField } from './media-field';
import { TargetWordInput } from './target-word-input';

type Props = {
  attribute: SchemaAttributeDTO;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  /** Given for the card's TARGET_WORD field: suggestions and dictionary fill. */
  onLookup?: (text: string, wordId?: number) => void;
  isLookupLoading?: boolean;
};

export function DynamicFormField({
  attribute,
  value,
  onChange,
  error,
  onLookup,
  isLookupLoading,
}: Props) {
  const isMultiline =
    attribute.semanticRole === 'DEFINITION' || attribute.semanticRole === 'EXAMPLE_SENTENCE';

  // Render based on data type
  switch (attribute.dataType) {
    case 'NUMBER':
      return (
        <View className="mb-4">
          <Input
            label={`${attribute.label}${attribute.required ? ' *' : ''}`}
            placeholder={`${translate('learn.add_word.enter')} ${attribute.label.toLowerCase()}...`}
            value={value !== undefined && value !== null ? String(value) : ''}
            onChangeText={onChange}
            keyboardType="numeric"
            error={error}
          />
        </View>
      );

    case 'BOOLEAN': {
      const boolValue = Boolean(value === true || value === 'true');
      return (
        <View className="mb-4">
          <View className="flex-row items-center justify-between rounded-2xl border border-line bg-neutral-50/50 p-4 dark:bg-neutral-800/40">
            <View className="mr-3 flex-1">
              <Text className="font-nunito text-sm font-bold text-mascot-navy dark:text-white">
                {attribute.label}
                {attribute.required && <Text className="text-red-500"> *</Text>}
              </Text>
              <Text className="mt-0.5 font-inter text-xs text-neutral-400">
                {boolValue
                  ? translate('learn.add_word.boolean_enabled')
                  : translate('learn.add_word.boolean_disabled')}
              </Text>
            </View>
            <Switch value={boolValue} onValueChange={onChange} />
          </View>
          {error && <Text className="mt-1 font-inter text-xs text-red-500">{error}</Text>}
        </View>
      );
    }

    case 'AUDIO':
    case 'IMAGE':
      return (
        <MediaField
          type={attribute.dataType}
          label={`${attribute.label}${attribute.required ? ' *' : ''}`}
          value={value}
          onChange={onChange}
          error={error}
        />
      );

    case 'DATE':
      return (
        <View className="mb-4">
          <Input
            label={`${attribute.label}${attribute.required ? ' *' : ''}`}
            placeholder="YYYY-MM-DD"
            value={value || ''}
            onChangeText={onChange}
            error={error}
          />
        </View>
      );

    case 'TEXT':
    default:
      if (attribute.semanticRole === 'TARGET_WORD' && onLookup) {
        return (
          <TargetWordInput
            label={`${attribute.label}${attribute.required ? ' *' : ''}`}
            value={value || ''}
            onChange={onChange}
            error={error}
            onPick={onLookup}
            isLookupLoading={isLookupLoading}
          />
        );
      }
      return (
        <View className="mb-4">
          <View className="relative">
            <Input
              label={`${attribute.label}${attribute.required ? ' *' : ''}`}
              placeholder={`${translate('learn.add_word.enter')} ${attribute.label.toLowerCase()}...`}
              value={value || ''}
              onChangeText={onChange}
              multiline={isMultiline}
              numberOfLines={isMultiline ? 3 : 1}
              className={isMultiline ? 'h-20 py-2.5 text-start' : undefined}
              style={isMultiline ? { textAlignVertical: 'top' } : undefined}
              error={error}
            />
          </View>
        </View>
      );
  }
}
