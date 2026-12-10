import type { ActivationResultDTO, InventoryItemDTO } from '@/features/shop/types';
import { router } from 'expo-router';
import { ZapIcon } from 'lucide-react-native';
import * as React from 'react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSurface } from '@/components/ui';
import { generateIdempotencyKey } from '@/features/quiz/utils/idempotency';
import { isOutcomeUnknown, parseShopError } from '@/features/shop/api';
import { useActivateBoosterMutation } from '@/features/shop/hooks/use-shop-queries';
import { translate } from '@/lib/i18n';
import { ShopModalBackdrop } from './shop-modal-backdrop';
import { ShopButton as Button } from './shop-button';

/** HH:mm, plus the date when expiry is not on the server's current day (a 180-minute booster can cross midnight). */
function formatUntil(expiresAt: string, serverNow: string, locale: string) {
  const end = new Date(expiresAt);
  const time = end.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  return end.toDateString() === new Date(serverNow).toDateString()
    ? time
    : `${time} ${end.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })}`;
}

export type BoosterItem = Pick<InventoryItemDTO, 'itemId' | 'name' | 'config' | 'quantity'>;

/**
 * Activation spends a card and starts a clock, so it is confirmed first and its result shown,
 * with the next step (a quiz) right there. Errors are toasted by the mutation; a definitive one closes
 * the modal, an unknown outcome (no response / 5xx) keeps it open so the retry reuses the key.
 */
export function BoosterActivateModal({
  item,
  onClose,
}: {
  item: BoosterItem | null;
  onClose: () => void;
}) {
  const activate = useActivateBoosterMutation();
  const s = useSurface();
  const { t, i18n } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const [result, setResult] = useState<ActivationResultDTO | null>(null);
  // One key per opening: a retried tap after a lost response replays instead of spending a second card.
  const idempotencyKey = useMemo(() => (item ? generateIdempotencyKey() : ''), [item]);

  if (!item) {
    return null;
  }

  const multiplier = item.config?.multiplier ?? 2;
  const minutes = item.config?.durationMinutes ?? 30;

  const close = () => {
    if (activate.isPending) {
      return;
    }
    setResult(null);
    onClose();
  };

  const confirm = async () => {
    try {
      setResult(await activate.mutateAsync({ itemId: item.itemId, idempotencyKey }));
    } catch (err) {
      if (!isOutcomeUnknown(parseShopError(err))) {
        close();
      }
    }
  };

  // A replayed key returns the original activation, which may already be over (compare on server time).
  const expired =
    result != null && Date.parse(result.activation.expiresAt) <= Date.parse(result.serverNow);
  const until = result
    ? formatUntil(result.activation.expiresAt, result.serverNow, i18n.language)
    : '';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <ShopModalBackdrop>
        <ScrollView
          style={{ backgroundColor: s.surface, borderColor: s.border, flexGrow: 0 }}
          className="max-h-full w-full max-w-[350px] rounded-[28px] border"
          contentContainerClassName="items-center p-6"
        >
          <View className="mb-3 size-16 items-center justify-center rounded-2xl bg-amber-400">
            <ZapIcon size={32} color="white" />
          </View>

          {result && expired ? (
            <>
              <Text
                style={{ color: s.text }}
                className="mb-1 text-center font-nunito text-[20px] font-extrabold"
              >
                {t('shopUi.boosterExpiredTitle')}
              </Text>
              <Text
                style={{ color: s.textMuted }}
                className="mb-5 text-center font-inter text-[14px] leading-relaxed"
              >
                {t('shopUi.boosterExpiredBody', { time: until, count: result.quantity })}
              </Text>
              <Button
                variant="primary"
                label={t('shopUi.close')}
                textClassName="font-nunito"
                onPress={close}
              />
            </>
          ) : result ? (
            <>
              <Text
                style={{ color: s.text }}
                className="mb-1 text-center font-nunito text-[20px] font-extrabold"
              >
                {t('shopUi.boosterActivatedTitle', { multiplier: result.activation.multiplier })}
              </Text>
              <Text
                style={{ color: s.textMuted }}
                className="mb-5 text-center font-inter text-[14px] leading-relaxed"
              >
                {t('shopUi.boosterActivatedBody', {
                  time: until,
                  count: result.quantity,
                  multiplier: result.activation.multiplier,
                })}
              </Text>
              <View className="w-full gap-2.5">
                <Button
                  variant="primary"
                  label={t('shopUi.startQuiz')}
                  textClassName="font-nunito"
                  onPress={() => {
                    close();
                    router.push('/study/quiz-setup');
                  }}
                />
                <Button
                  variant="ghost"
                  label={t('shopUi.close')}
                  textClassName="font-nunito"
                  onPress={close}
                />
              </View>
            </>
          ) : (
            <>
              <Text
                style={{ color: s.text }}
                className="mb-1 text-center font-nunito text-[20px] font-extrabold"
              >
                {t('shopUi.boosterConfirmTitle')}
              </Text>
              <Text
                style={{ color: s.textMuted }}
                className="mb-2 text-center font-inter text-[14px] leading-relaxed"
              >
                {t('shopUi.boosterConfirmBody', { name: item.name, multiplier, minutes })}
              </Text>
              <Text
                style={{ color: s.textMuted }}
                className="mb-5 text-center font-inter text-[13px]"
              >
                {t('shopUi.boosterConfirmFootnote', { count: Math.max(0, item.quantity - 1) })}
              </Text>
              <View className={fontScale > 1.3 ? 'w-full gap-3' : 'w-full flex-row gap-3'}>
                <Button
                  variant="secondary"
                  label={t('shopUi.later')}
                  className={fontScale > 1.3 ? '' : 'flex-1 px-3'}
                  disabled={activate.isPending}
                  onPress={close}
                />
                <Button
                  variant="primary"
                  label={t('shopUi.actionActivate')}
                  className={fontScale > 1.3 ? '' : 'flex-1 px-3'}
                  loading={activate.isPending}
                  onPress={() => void confirm()}
                />
              </View>
            </>
          )}
        </ScrollView>
      </ShopModalBackdrop>
    </Modal>
  );
}
