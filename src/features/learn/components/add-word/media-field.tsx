import type { MediaType } from '@/lib/storage/card-media';
import { useMutation } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { CardMedia } from '@/features/card-renderer/components/card-media';
import { translate } from '@/lib/i18n';
import { uploadCardMedia, uploadKey } from '@/lib/storage/card-media';

type Props = {
  type: MediaType;
  label: string;
  value?: string;
  error?: string;
  onChange: (key: string) => void;
};

export function MediaField({ type, label, value, error, onChange }: Props) {
  const image = type === 'IMAGE';
  const upload = useMutation({
    mutationKey: uploadKey,
    retry: false,
    mutationFn: async () => {
      const result = await DocumentPicker.getDocumentAsync({
        type: image ? 'image/*' : 'audio/*',
        copyToCacheDirectory: true,
      });
      if (result.canceled) return null;
      return uploadCardMedia(type, result.assets[0]);
    },
  });

  return (
    <View className="mb-4 gap-2">
      <Text className="font-nunito text-sm font-bold text-mascot-navy dark:text-white">
        {label}
      </Text>
      {value && /^(cards\/|https?:\/\/)/i.test(value) && (
        <CardMedia key={value} type={type} value={value} label={label} />
      )}
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          disabled={upload.isPending}
          onPress={() => upload.mutate(undefined, { onSuccess: key => key && onChange(key) })}
          className="flex-1 items-center rounded-xl border border-primary-300 bg-primary-50 py-3 active:opacity-70 dark:bg-primary-900"
        >
          {upload.isPending ? (
            <ActivityIndicator />
          ) : (
            <Text className="font-nunito font-bold text-primary-700 dark:text-primary-100">
              {image
                ? translate('learn.add_word.pick_image')
                : translate('learn.add_word.pick_audio')}
            </Text>
          )}
        </Pressable>
        {!!value && (
          <Pressable
            accessibilityRole="button"
            disabled={upload.isPending}
            onPress={() => {
              upload.reset();
              onChange('');
            }}
            className="p-2"
          >
            <Text className="font-nunito font-bold text-red-500">
              {translate('learn.add_word.media_remove')}
            </Text>
          </Pressable>
        )}
      </View>
      <Text className="text-xs text-neutral-500 dark:text-neutral-300">
        {image ? 'JPG, PNG, GIF, WebP · ≤ 10 MB' : 'MP3, M4A, WAV, AAC, OGG · ≤ 10 MB'}
      </Text>
      {(upload.isError || error) && (
        <Text className="text-xs text-red-500">
          {upload.isError ? translate('learn.add_word.media_error') : error}
        </Text>
      )}
    </View>
  );
}
