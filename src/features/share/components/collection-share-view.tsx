import type { CollectionRef } from '@/features/learn/types';
import * as React from 'react';
import { ActivityIndicator, Pressable, Share, View } from 'react-native';
import { Button, showDialog, showErrorMessage, showSuccessMessage, Text, useSurface } from '@/components/ui';
import { ChevronLeftIcon, CopyIcon, ShareIcon } from '@/components/ui/icons';
import { Switch } from '@/components/ui/switch';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { copyText } from '@/lib/clipboard';
import { translate } from '@/lib/i18n';
import { useShareSettings, useShareStatus } from '../api';
import { shareMessage } from '../share-code';

type Props = {
  collection: CollectionRef;
  onBack: () => void;
};

/** Owner's sharing panel in the collection options sheet: make a code, send it, change images, turn it off. */
export function CollectionShareView({ collection, onBack }: Props) {
  const surface = useSurface();
  const ownerName = useAuthStore(s => s.user?.firstName?.trim() || null);
  const status = useShareStatus(collection.id);
  const { enable, update, disable } = useShareSettings(collection.id);
  const [includeImages, setIncludeImages] = React.useState(false);
  const active = status.data?.active === true;
  const shownImages = active ? status.data!.includeImages : includeImages;
  const busy = enable.isPending || update.isPending || disable.isPending;

  const onToggleImages = (value: boolean) => {
    if (!active) {
      setIncludeImages(value);
      return;
    }
    update.mutate({ includeImages: value }, { onError: () => showErrorMessage(translate('share.error')) });
  };

  const onCreate = () => enable.mutate({ includeImages }, { onError: () => showErrorMessage(translate('share.error')) });

  const onCopy = () => {
    if (!status.data?.code)
      return;
    copyText(status.data.code);
    showSuccessMessage(translate('share.copied', { code: status.data.code }));
  };

  const onSend = () => {
    if (!status.data?.code)
      return;
    void Share.share({ message: shareMessage(status.data.code, collection.name, ownerName) });
  };

  const onTurnOff = () => showDialog({
    title: translate('share.off_title'),
    message: translate('share.off_body', { code: status.data?.code ?? '' }),
    buttons: [
      { text: translate('share.cancel'), style: 'cancel' },
      {
        text: translate('share.off_confirm'),
        style: 'destructive',
        onPress: () => disable.mutate(undefined, { onError: () => showErrorMessage(translate('share.error')) }),
      },
    ],
  });

  return (
    <View testID="collection-share-view">
      <View className="mb-4 flex-row items-center border-b border-line pb-4">
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={translate('share.back')}
          hitSlop={10}
          className="mr-2 size-9 items-center justify-center rounded-full active:bg-pressed"
        >
          <ChevronLeftIcon width={20} height={20} color={surface.text} />
        </Pressable>
        <View className="flex-1">
          <Text className="font-nunito text-[17px] font-extrabold text-mascot-navy dark:text-white">
            {translate('share.title')}
          </Text>
          <Text className="font-inter text-[12.5px] text-neutral-500 dark:text-neutral-400" numberOfLines={1}>
            {collection.name}
          </Text>
        </View>
      </View>

      {status.isLoading
        ? <ActivityIndicator className="my-8" color={surface.textMuted} />
        : status.isError
          ? (
              <View className="items-center gap-3 py-6">
                <Text className="text-center font-inter text-[14px] text-neutral-500">{translate('share.load_error')}</Text>
                <Button variant="white" size="sm" fullWidth={false} label={translate('share.retry')} onPress={() => void status.refetch()} />
              </View>
            )
          : (
              <View className="gap-4">
                {active
                  ? (
                      <View className="items-center rounded-2xl border-2 border-dashed border-brand bg-brand/10 px-4 py-5">
                        <Text className="font-inter text-[12px] font-bold tracking-wide text-neutral-500 uppercase dark:text-neutral-400">
                          {translate('share.code_label')}
                        </Text>
                        <View className="mt-1 flex-row items-center gap-2">
                          <Text
                            selectable
                            testID="share-code"
                            className="font-nunito text-[30px] font-black tracking-[3px] text-mascot-navy dark:text-white"
                          >
                            {status.data!.code}
                          </Text>
                          <Pressable
                            testID="share-copy"
                            onPress={onCopy}
                            accessibilityRole="button"
                            accessibilityLabel={translate('share.copy')}
                            hitSlop={10}
                            className="size-10 items-center justify-center rounded-xl border border-line bg-surface active:bg-pressed"
                          >
                            <CopyIcon width={20} height={20} color={surface.text} />
                          </Pressable>
                        </View>
                        <Text className="mt-1 font-inter text-[12.5px] text-neutral-500 dark:text-neutral-400">
                          {translate('share.import_count', { count: status.data!.importCount })}
                        </Text>
                      </View>
                    )
                  : (
                      <Text className="font-inter text-[14px] leading-[21px] text-neutral-600 dark:text-neutral-300">
                        {translate('share.intro')}
                      </Text>
                    )}

                <View className="flex-row items-center gap-3 rounded-2xl bg-surface-raised p-3.5">
                  <View className="flex-1">
                    <Text className="font-nunito text-[15px] font-bold text-mascot-navy dark:text-white">
                      {translate('share.include_images')}
                    </Text>
                    <Text className="mt-0.5 font-inter text-[12.5px] leading-[18px] text-neutral-500 dark:text-neutral-400">
                      {translate(active ? 'share.include_images_later' : 'share.include_images_hint')}
                    </Text>
                  </View>
                  <Switch
                    testID="share-include-images"
                    value={shownImages}
                    onValueChange={onToggleImages}
                    disabled={busy}
                  />
                </View>

                {active
                  ? (
                      <View className="gap-1">
                        <Button
                          testID="share-send"
                          label={translate('share.send')}
                          icon={<ShareIcon width={18} height={18} color={surface.onBrand} />}
                          onPress={onSend}
                          disabled={busy}
                        />
                        <Button
                          testID="share-turn-off"
                          variant="ghost"
                          label={translate('share.turn_off')}
                          textClassName="text-rose-600 dark:text-rose-400"
                          onPress={onTurnOff}
                          disabled={busy}
                        />
                      </View>
                    )
                  : (
                      <Button testID="share-create" label={translate('share.create')} onPress={onCreate} loading={enable.isPending} />
                    )}
              </View>
            )}
    </View>
  );
}
