import type { MediaType } from '@/lib/storage/card-media';
import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { Volume2Icon } from '@/components/ui/icons';
import { Image } from '@/components/ui/image';
import { Text } from '@/components/ui/text';
import { useTts } from '@/lib/hooks/use-tts';
import { translate } from '@/lib/i18n';
import { cardMediaUrl } from '@/lib/storage/card-media';

type Props = { type: MediaType; value: string; label?: string };

export function CardMedia({ type, value, label }: Props) {
  const { speak, stop, isPlaying, failed } = useTts();
  const [broken, setBroken] = React.useState(false);
  const {
    data: uri,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['card-media', value],
    queryFn: () => cardMediaUrl(value),
    staleTime: 20 * 60 * 1000,
    refetchInterval: value.startsWith('cards/') ? 25 * 60 * 1000 : false,
    retry: 1,
  });

  if (isError || broken) {
    return (
      <Pressable
        onPress={() => {
          setBroken(false);
          void refetch();
        }}
        className="py-3"
      >
        <Text className="text-sm text-red-500">{translate('learn.add_word.media_retry')}</Text>
      </Pressable>
    );
  }
  if (!uri || (isFetching && type === 'IMAGE')) return <ActivityIndicator />;

  if (type === 'IMAGE') {
    return (
      <Image
        source={{ uri }}
        accessibilityLabel={label}
        className="h-48 w-full rounded-2xl bg-neutral-100 dark:bg-neutral-800"
        contentFit="contain"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        onPress={() => (isPlaying ? stop() : void speak(uri, { recorded: true }))}
        className="flex-row items-center justify-center gap-2 rounded-2xl bg-lime-100 px-4 py-3 active:opacity-70"
      >
        <Volume2Icon width={18} height={18} color="#4D7C0F" />
        <Text className="font-nunito text-sm font-bold text-lime-900">
          {isPlaying
            ? translate('learn.add_word.media_stop')
            : translate('learn.add_word.media_play')}
        </Text>
      </Pressable>
      {failed && (
        <Text className="text-sm text-red-500">{translate('learn.add_word.audio_error')}</Text>
      )}
    </View>
  );
}
