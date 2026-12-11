import type { SharePreview } from './api';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  FocusAwareStatusBar,
  ScreenHeader,
  showErrorMessage,
  showSuccessMessage,
  Text,
  useSurface,
} from '@/components/ui';
import { FolderIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';
import { existingCopyId, shareErrorCode, useImportShare, useSharePreview } from './api';
import { extractShareCode } from './share-code';

/** Error text for a failed preview or import; null when it is a plain network or server error. */
export function shareErrorMessage(error: unknown): string {
  switch (shareErrorCode(error)) {
    case 'SHARE_NOT_FOUND':
      return translate('share.err_not_found');
    case 'SHARE_CODE_INVALID':
      return translate('share.err_invalid');
    case 'SHARE_OWN_COLLECTION':
      return translate('share.err_own');
    case 'SHARE_ALREADY_IMPORTED':
      return translate('share.err_already');
    case 'SHARE_TOO_LARGE':
      return translate('share.err_too_large');
    case 'SHARE_TOO_MANY_ATTEMPTS':
      return translate('share.err_too_many');
    default:
      return translate('share.error');
  }
}

/** "Nhập mã": paste the share message (or type the code), see what it is, add a copy to the library. */
export function ImportCollectionScreen() {
  const router = useRouter();
  const surface = useSurface();
  const [text, setText] = React.useState('');
  const [preview, setPreview] = React.useState<SharePreview | null>(null);
  const previewMutation = useSharePreview();
  const importMutation = useImportShare();
  const code = extractShareCode(text);

  const openCollection = (id: number, name: string) =>
    router.replace({
      pathname: '/(app)/collections/[id]',
      params: { id: String(id), name, type: 'USER' },
    });

  const onChangeText = (value: string) => {
    setText(value);
    setPreview(null);
  };

  const onLookUp = () => {
    if (!code) return;
    previewMutation.mutate(code, {
      onSuccess: setPreview,
      onError: error => showErrorMessage(shareErrorMessage(error)),
    });
  };

  const onImport = () => {
    if (!preview) return;
    importMutation.mutate(preview.code, {
      onSuccess: result => {
        showSuccessMessage(translate('share.imported', { name: result.collectionName }), {
          big: true,
        });
        openCollection(result.collectionId, result.collectionName);
      },
      onError: error => {
        const existing = existingCopyId(error);
        if (existing) setPreview({ ...preview, importedCollectionId: existing });
        showErrorMessage(shareErrorMessage(error));
      },
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: surface.headerBg }} edges={['top', 'bottom']}>
      <FocusAwareStatusBar />
      <ScreenHeader title={translate('share.import_title')} onBack={() => router.back()} />
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName="gap-4 p-4"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="font-inter text-[14px] leading-[21px] text-neutral-600 dark:text-neutral-300">
          {translate('share.import_intro')}
        </Text>
        <TextInput
          testID="share-import-input"
          value={text}
          onChangeText={onChangeText}
          placeholder={translate('share.import_placeholder')}
          placeholderTextColor={surface.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          multiline
          style={{
            color: surface.text,
            borderColor: surface.border,
            backgroundColor: surface.surface,
            minHeight: 96,
            textAlignVertical: 'top',
          }}
          className="rounded-2xl border-2 p-3.5 font-inter text-[15px]"
        />
        {text.trim().length > 0 && (
          <Text
            testID="share-import-detected"
            className="font-inter text-[13px] font-semibold text-neutral-500 dark:text-neutral-400"
          >
            {code ? translate('share.detected', { code }) : translate('share.not_detected')}
          </Text>
        )}

        {!preview && (
          <Button
            testID="share-import-lookup"
            label={translate('share.look_up')}
            onPress={onLookUp}
            disabled={!code}
            loading={previewMutation.isPending}
          />
        )}

        {preview && (
          <View
            testID="share-preview"
            className="gap-3 rounded-2xl border-2 border-line bg-surface p-4"
          >
            <View className="flex-row items-center gap-3">
              <View className="size-12 items-center justify-center rounded-2xl bg-lime-50 dark:bg-lime-950/40">
                <FolderIcon width={22} height={22} color="#65A30D" />
              </View>
              <View className="flex-1">
                <Text
                  className="font-nunito text-[17px] font-extrabold text-mascot-navy dark:text-white"
                  numberOfLines={2}
                >
                  {preview.collectionName}
                </Text>
                {!!preview.ownerName && (
                  <Text className="font-inter text-[13px] text-neutral-500 dark:text-neutral-400">
                    {translate('share.by', { owner: preview.ownerName })}
                  </Text>
                )}
              </View>
            </View>
            <Text className="font-inter text-[13.5px] text-neutral-600 dark:text-neutral-300">
              {translate('share.counts', { topics: preview.topicCount, cards: preview.cardCount })}
              {' · '}
              {translate(preview.includeImages ? 'share.with_images' : 'share.without_images')}
            </Text>

            {preview.ownCollection ? (
              <Text className="font-inter text-[13.5px] font-semibold text-amber-700 dark:text-amber-300">
                {translate('share.err_own')}
              </Text>
            ) : preview.importedCollectionId ? (
              <View className="gap-2">
                <Text className="font-inter text-[13.5px] font-semibold text-amber-700 dark:text-amber-300">
                  {translate('share.err_already')}
                </Text>
                <Button
                  testID="share-open-existing"
                  variant="white"
                  label={translate('share.open_existing')}
                  onPress={() =>
                    openCollection(preview.importedCollectionId!, preview.collectionName)
                  }
                />
              </View>
            ) : (
              <Button
                testID="share-import-confirm"
                label={translate('share.add_to_library')}
                onPress={onImport}
                loading={importMutation.isPending}
              />
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
