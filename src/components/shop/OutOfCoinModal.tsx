import type { ShopItemDTO } from '@/features/shop/types';
import { Image as ExpoImage } from 'expo-image';
import { router } from 'expo-router';
import { BookOpenIcon, TargetIcon, XIcon } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Coin3D } from '@/components/snapvocab';
import { useSurface } from '@/components/ui';
import { ShopModalBackdrop } from './shop-modal-backdrop';
import { ShopButton } from './shop-button';

type OutOfCoinModalProps = {
  visible: boolean;
  item: ShopItemDTO | null;
  userCoins: number;
  onClose: () => void;
};

export function OutOfCoinModal({ visible, item, userCoins, onClose }: OutOfCoinModalProps) {
  const s = useSurface();
  const isDark = s.isDark;
  const { t, i18n } = useTranslation();
  const scaleValue = useSharedValue(0.85);
  const opacityValue = useSharedValue(0);

  React.useEffect(() => {
    if (visible) {
      scaleValue.value = withSpring(1, { damping: 14, stiffness: 120 });
      opacityValue.value = withTiming(1, { duration: 200 });
    } else {
      scaleValue.value = 0.85;
      opacityValue.value = 0;
    }
  }, [visible]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleValue.value }],
    opacity: opacityValue.value,
  }));

  if (!item) return null;

  const missingCoins = Math.max(0, item.price - userCoins);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <ShopModalBackdrop>
        <Animated.View
          style={[
            animatedStyle,
            {
              backgroundColor: s.surface,
              borderRadius: 36,
              borderWidth: 2,
              borderColor: isDark ? '#544220' : '#FED7AA',
              borderBottomWidth: 6,
              borderBottomColor: isDark ? '#3D2F17' : '#FDBA74',
              maxWidth: 350,
              width: '100%',
              overflow: 'hidden',
            },
          ]}
          className="relative max-h-full items-center p-6 shadow-2xl"
        >
          {/* Close button */}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('shopUi.close')}
            hitSlop={8}
            style={{ borderRadius: 20, backgroundColor: s.surfaceMuted }}
            className="absolute top-4 right-4 z-10 size-8 items-center justify-center active:opacity-70"
          >
            <XIcon size={16} color="#757793" />
          </Pressable>

          {/* Snapy Mascot in soft circular badge */}
          <ScrollView className="w-full shrink" contentContainerClassName="items-center">
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: isDark ? '#24201A' : '#FFF7ED',
                borderWidth: 2,
                borderColor: isDark ? '#544220' : '#FFEDD5',
              }}
              className="mb-3 items-center justify-center shadow-sm"
            >
              <ExpoImage
                source={require('../../assets/images/snapy-curious.png')}
                style={{ width: 80, height: 80 }}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            </View>

            {/* Title & Guidance */}
            <Text
              style={{ color: s.text }}
              className="mb-1 text-center font-nunito text-[22px] font-extrabold"
            >
              {t('shopUi.outOfCoinsTitle')}
            </Text>
            <Text
              style={{ color: s.textMuted }}
              className="mb-4 px-2 text-center font-inter text-[13px] leading-relaxed font-medium"
            >
              {/* The server said "not enough" but the local balance disagrees: it is stale, so no number. */}
              {missingCoins > 0
                ? t('shopUi.outOfCoinsNeed', {
                    amount: missingCoins.toLocaleString(i18n.language),
                    name: item.name,
                  })
                : t('shopUi.outOfCoinsNeedUnknown', { name: item.name })}
            </Text>

            {/* Price & Balance Pill */}
            <View
              style={{
                borderRadius: 18,
                backgroundColor: isDark ? '#24201A' : '#FFFBEB',
                borderWidth: 1,
                borderColor: isDark ? '#544220' : '#FEF3C7',
              }}
              className="mb-5 w-full flex-row items-center justify-around py-3"
            >
              <View className="flex-1 items-center">
                <Text className="mb-1 text-center font-inter text-[11px] font-bold text-amber-800 uppercase dark:text-amber-400">
                  {t('shopUi.itemPrice')}
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <Coin3D size="xs" />
                  <Text className="font-nunito text-[16px] font-extrabold text-amber-900 tabular-nums dark:text-warning-300">
                    {item.price.toLocaleString(i18n.language)}
                  </Text>
                </View>
              </View>

              <View
                style={{ width: 1, height: 28, backgroundColor: isDark ? '#544220' : '#FDE68A' }}
              />

              <View className="flex-1 items-center">
                <Text className="mb-1 text-center font-inter text-[11px] font-bold text-neutral-400 uppercase dark:text-neutral-400">
                  {t('shopUi.youHave')}
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <Coin3D size="xs" />
                  <Text className="font-nunito text-[16px] font-extrabold text-neutral-700 tabular-nums dark:text-neutral-200">
                    {userCoins.toLocaleString(i18n.language)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Earn Coin CTAs */}
            <View className="w-full gap-2.5">
              <ShopButton
                variant="reward"
                size="default"
                label={t('shopUi.earnCoinsMissions')}
                icon={<TargetIcon size={18} color={isDark ? '#2A2006' : '#4A3300'} />}
                onPress={() => {
                  onClose();
                  router.push('/missions' as any);
                }}
              />

              <ShopButton
                variant="secondary"
                size="default"
                label={t('shopUi.continueLearning')}
                icon={<BookOpenIcon size={16} color={s.textMuted} />}
                onPress={() => {
                  onClose();
                  router.dismissTo('/learn');
                }}
              />
            </View>
          </ScrollView>
        </Animated.View>
      </ShopModalBackdrop>
    </Modal>
  );
}
