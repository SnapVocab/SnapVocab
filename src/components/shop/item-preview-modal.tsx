import type { ReactNode } from 'react';
import type { ShopItemDTO } from '@/features/shop/types';
import { XIcon } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { AvatarFrame } from '@/components/snapvocab';
import { useSurface } from '@/components/ui';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { FlipCardContainer } from '@/features/card-renderer/components/flip-card-container';
import { shopItemDescription, shopItemTitle } from '@/features/shop/utils/item-presentation';
import { ShopModalBackdrop } from './shop-modal-backdrop';
import { ShopButton as Button } from './shop-button';
import { ShopBuyAction } from './ShopItemCard';

/** What a preview needs; Shop passes a catalog item, Kho đồ an owned inventory item (no price). */
export type PreviewItem = Pick<ShopItemDTO, 'type' | 'code' | 'name' | 'config'> & {
  description?: string | null;
  price?: number;
  owned: boolean;
  equipped: boolean;
  blockReason?: ShopItemDTO['blockReason'];
};

type PreviewModalProps = {
  item: PreviewItem | null;
  onClose: () => void;
  /** Buy when not owned, equip when owned. Not called for the equipped item. */
  onAction: () => void;
  balance?: number;
  purchaseDisabled?: boolean;
};

function PreviewSheet({
  item,
  onClose,
  onAction,
  balance,
  purchaseDisabled,
  children,
}: PreviewModalProps & { item: PreviewItem; children: ReactNode }) {
  const s = useSurface();
  const { t } = useTranslation();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <ShopModalBackdrop sheet>
        <View
          style={{ backgroundColor: s.surface }}
          className="max-h-[90%] rounded-t-[28px] px-5 pt-4 pb-8"
        >
          <View className="mb-4 flex-row items-center justify-between">
            <Text
              style={{ color: s.text }}
              className="flex-1 font-nunito text-[18px] font-extrabold"
            >
              {item.type === 'CARD_FRAME' ? t('shopUi.previewCardFrame') : t('shopUi.previewFrame')}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('shopUi.close')}
              onPress={onClose}
              style={{ backgroundColor: s.surfaceMuted }}
              className="size-9 items-center justify-center rounded-full active:opacity-70"
            >
              <XIcon size={18} color={s.textMuted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {children}

            <Text
              style={{ color: s.text }}
              className="mt-4 text-center font-nunito text-[18px] font-extrabold"
            >
              {shopItemTitle(item, t)}
            </Text>
            {shopItemDescription(item, t) ? (
              <Text
                style={{ color: s.textMuted }}
                className="my-1 text-center font-inter text-[13px] leading-relaxed"
              >
                {shopItemDescription(item, t)}
              </Text>
            ) : null}
          </ScrollView>

          <View className="mt-4">
            {item.equipped ? (
              <Button
                variant="secondary"
                label={t('shopUi.actionEquipped')}
                textClassName="font-nunito"
                disabled
              />
            ) : item.owned ? (
              <Button
                variant="primary"
                label={t('shopUi.actionEquip')}
                textClassName="font-nunito"
                onPress={onAction}
              />
            ) : (
              <ShopBuyAction
                item={{ ...item, price: item.price ?? 0 }}
                balance={balance}
                disabled={purchaseDisabled}
                showBuyLabel
                onPress={onAction}
              />
            )}
          </View>
        </View>
      </ShopModalBackdrop>
    </Modal>
  );
}

/** The tapped frame on the learner's own avatar at profile size; a card frame on a sample card that flips like in study. */
export function FramePreviewModal({ item, ...props }: PreviewModalProps) {
  const avatarUrl = useAuthStore(state => state.user?.avatarUrl);
  const s = useSurface();
  const { t } = useTranslation();
  if (!item) {
    return null;
  }
  if (item.type === 'CARD_FRAME') {
    const face = (text: string, hint: string) => (
      <View className="flex-1 items-center justify-center gap-2 px-4">
        <Text style={{ color: s.text }} className="text-center font-nunito text-[28px] font-black">
          {text}
        </Text>
        <Text
          style={{ color: s.textMuted }}
          className="text-center font-inter text-[12px] font-semibold"
        >
          {hint}
        </Text>
      </View>
    );
    return (
      <PreviewSheet item={item} {...props}>
        <View style={{ backgroundColor: s.background }} className="rounded-3xl px-6 py-5">
          <FlipCardContainer
            frameUrl={item.config?.frameUrl}
            maxHeight={360}
            frontContent={face(t('shopUi.cardFrameSampleFront'), t('shopUi.cardFrameTapToFlip'))}
            backContent={face(t('shopUi.cardFrameSampleBack'), t('shopUi.cardFrameStudyHint'))}
          />
        </View>
      </PreviewSheet>
    );
  }
  return (
    <PreviewSheet item={item} {...props}>
      <View style={{ backgroundColor: s.background }} className="items-center rounded-3xl py-6">
        <AvatarFrame
          frameUrl={item.config?.frameUrl}
          avatarUri={avatarUrl}
          avatarSource={require('../../assets/images/snapy-happy.png')}
          size="hero"
        />
      </View>
    </PreviewSheet>
  );
}
