import type { BottomSheetBackdropProps, BottomSheetModal } from '@gorhom/bottom-sheet';
import type { PracticeTarget } from './pronunciation-practice-panel';
import { BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '@/components/ui';
import { AppBottomSheetModal } from '@/components/ui/app-bottom-sheet-modal';
import { CloseIcon, MicIcon } from '@/components/ui/icons';
import { useColorMode, useSurface } from '@/components/ui/surface';
import { translate } from '@/lib/i18n';
import { PronunciationPracticePanel } from './pronunciation-practice-panel';

type Props = {
  ref: React.Ref<BottomSheetModal | null>;
  target: PracticeTarget | null;
  onDismiss?: () => void;
};

export function PronunciationQuickSheet({ ref, target, onDismiss }: Props) {
  const insets = useSafeAreaInsets();
  const surface = useSurface();
  const isDark = useColorMode() === 'dark';
  const sheetRef = React.useRef<BottomSheetModal>(null);

  React.useImperativeHandle(ref, () => sheetRef.current as BottomSheetModal, []);

  const renderBackdrop = React.useCallback(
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

  return (
    <AppBottomSheetModal
      ref={sheetRef}
      snapPoints={['70%', '92%']}
      enableDynamicSizing={false}
      backdropComponent={renderBackdrop}
      onDismiss={onDismiss}
      handleIndicatorStyle={{ backgroundColor: surface.border, width: 40, height: 4 }}
      backgroundStyle={{
        backgroundColor: surface.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
    >
      <BottomSheetScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 6,
          paddingBottom: Math.max(insets.bottom, 16) + 20,
        }}
      >
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-3">
            <View className="size-10 items-center justify-center rounded-xl bg-teal-100 dark:bg-teal-500/20">
              <MicIcon width={20} height={20} color={isDark ? '#2DD4BF' : '#0D9488'} />
            </View>
            <Text className="font-nunito text-lg font-black text-mascot-navy dark:text-white">
              {translate('pronunciation.quick_sheet_title')}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={translate('mnemonic.close')}
            onPress={() => sheetRef.current?.dismiss()}
            className="size-11 items-center justify-center rounded-full active:bg-slate-100 dark:active:bg-slate-800"
          >
            <CloseIcon width={20} height={20} color={surface.textMuted} />
          </Pressable>
        </View>

        {target && <PronunciationPracticePanel target={target} compact />}
      </BottomSheetScrollView>
    </AppBottomSheetModal>
  );
}
