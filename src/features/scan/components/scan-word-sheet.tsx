import type { BottomSheetBackdropProps, BottomSheetModal } from '@gorhom/bottom-sheet';
import type { RefObject } from 'react';
import type { ScanItem } from '../types';
import { BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui';
import { AppBottomSheetModal } from '@/components/ui/app-bottom-sheet-modal';
import { CloseIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { WordExamples, WordHeader, WordMeanings } from '@/features/lookup/components';
import { translate } from '@/lib/i18n';
import { primaryIpa } from '../display';

function renderBackdrop(props: BottomSheetBackdropProps) {
  return (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={0}
      disappearsOnIndex={-1}
      pressBehavior="close"
    />
  );
}

export function ScanWordSheet({
  sheetRef,
  item,
}: {
  sheetRef: RefObject<BottomSheetModal | null>;
  item: ScanItem | null;
}) {
  const surface = useSurface();
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['85%'], []);
  const word = item?.word;
  const meanings = word?.meanings?.map(({ definition, pos, example }) => ({
    definition,
    pos: pos ?? undefined,
    example: example ?? undefined,
  }));
  const translations = [
    ...new Set(
      word?.translations
        ?.filter(translation => translation.langCode === 'vi')
        .map(translation => translation.translation.trim())
        .filter(Boolean),
    ),
  ];

  return (
    <AppBottomSheetModal
      ref={sheetRef}
      snapPoints={snapPoints}
      enableDynamicSizing={false}
      enablePanDownToClose
      topInset={insets.top}
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: surface.surface }}
      handleIndicatorStyle={{ backgroundColor: surface.textMuted }}
    >
      <View className="flex-row items-center justify-between border-b border-line px-5 pb-2">
        <Text
          accessibilityRole="header"
          className="flex-1 font-nunito text-lg font-extrabold text-foreground"
          tx="word_detail.title"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translate('scan.result.close_meanings')}
          onPress={() => sheetRef.current?.dismiss()}
          className="size-12 items-center justify-center rounded-full active:bg-pressed"
        >
          <CloseIcon width={20} height={20} color={surface.textMuted} />
        </Pressable>
      </View>
      <BottomSheetScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: insets.bottom + 24,
        }}
      >
        {item && (
          <WordHeader word={word?.word ?? item.label} ipa={primaryIpa(word ?? null) ?? undefined} />
        )}
        {!word && (
          <Text className="text-sm text-muted-foreground" tx="scan.result.not_in_dictionary" />
        )}
        {translations.length > 0 && (
          <View className="mb-6 gap-2">
            <Text
              accessibilityRole="header"
              className="font-nunito text-base font-extrabold text-foreground"
              tx="scan.result.vietnamese_translations"
            />
            {translations.map(translation => (
              <Text key={translation} className="text-sm text-foreground">
                {translation}
              </Text>
            ))}
          </View>
        )}
        {word && !translations.length && !meanings?.length && (
          <Text className="text-sm text-muted-foreground" tx="word_detail.no_meanings_body" />
        )}
        <WordMeanings meanings={meanings} />
        <WordExamples meanings={meanings} />
      </BottomSheetScrollView>
    </AppBottomSheetModal>
  );
}
