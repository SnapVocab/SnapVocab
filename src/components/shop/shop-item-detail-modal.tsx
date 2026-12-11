import type { ShopItemDTO } from '@/features/shop/types';
import { XIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSurface } from '@/components/ui';
import {
  freezeCapacity,
  shopItemDescription,
  shopItemTitle,
} from '@/features/shop/utils/item-presentation';
import { ShopModalBackdrop } from './shop-modal-backdrop';
import { CardAction, ItemArtwork, ShopBuyAction } from './ShopItemCard';

export function ShopItemDetailModal({
  item,
  onClose,
  onBuy,
  balance,
  purchaseDisabled = false,
  purchaseHint,
}: {
  item: ShopItemDTO | null;
  onClose: () => void;
  onBuy: (item: ShopItemDTO) => void;
  purchaseDisabled?: boolean;
  balance?: number;
  /** Why the buy button is disabled (wallet loading or failed); shown right above it. */
  purchaseHint?: string;
}) {
  const s = useSurface();
  const { t } = useTranslation();
  if (!item) return null;
  const title = shopItemTitle(item, t);
  const description = shopItemDescription(item, t);
  const maxed = item.blockReason === 'MAX_QUANTITY_REACHED';
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <ShopModalBackdrop sheet>
        <View
          style={{ backgroundColor: s.surface }}
          className="max-h-[85%] rounded-t-[28px] px-5 pt-4 pb-8"
        >
          <View className="mb-2 flex-row items-center justify-between">
            <Text style={{ color: s.text }} className="flex-1 font-nunito text-lg font-extrabold">
              {t('shopUi.itemDetails')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('shopUi.close')}
              onPress={onClose}
              className="size-11 items-center justify-center rounded-full active:opacity-60"
            >
              <XIcon size={22} color={s.textMuted} />
            </Pressable>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerClassName="items-center gap-4 pb-5"
          >
            <View
              style={{ backgroundColor: s.surfaceMuted }}
              className="size-36 items-center justify-center rounded-full"
            >
              <ItemArtwork item={item} size={108} />
            </View>
            <Text style={{ color: s.text }} className="text-center font-nunito text-2xl font-black">
              {title}
            </Text>
            {item.type === 'XP_BOOSTER' && (
              <Text style={{ color: s.textMuted }} className="font-nunito text-base font-bold">
                {t('shopUi.duration', { minutes: item.config?.durationMinutes ?? 30 })}
              </Text>
            )}
            {item.type === 'XP_BOOSTER' && item.description && (
              <Text style={{ color: s.textMuted }} className="text-center font-inter text-sm">
                {t('shopUi.boosterTiming')}
              </Text>
            )}
            {description && (
              <Text style={{ color: s.textMuted }} className="w-full font-inter text-sm/relaxed">
                {description}
              </Text>
            )}
            {item.type === 'STREAK_FREEZE' ? (
              <View className="items-center gap-1">
                <Text style={{ color: s.text }} className="text-center font-inter text-sm">
                  {t('shop.freeze.summary', { max: freezeCapacity(item) })}
                </Text>
                <Text style={{ color: s.textMuted }} className="font-inter text-sm">
                  {t('shop.freeze.quantity', {
                    quantity: item.quantity,
                    max: freezeCapacity(item),
                  })}
                </Text>
              </View>
            ) : (
              item.quantity > 0 && (
                <Text style={{ color: s.textMuted }} className="font-inter text-sm">
                  {t('shopUi.ownedQuantity', { count: item.quantity })}
                </Text>
              )
            )}
          </ScrollView>
          {purchaseDisabled && purchaseHint && !maxed && (
            <Text
              accessibilityRole="alert"
              style={{ color: s.textMuted }}
              className="mb-2 text-center font-inter text-[13px]"
            >
              {purchaseHint}
            </Text>
          )}
          {maxed ? (
            <CardAction tone="disabled" label={t('shopUi.actionMaxed')} />
          ) : (
            <ShopBuyAction
              item={item}
              balance={balance}
              disabled={purchaseDisabled}
              onPress={() => onBuy(item)}
            />
          )}
        </View>
      </ShopModalBackdrop>
    </Modal>
  );
}
