import type { ReactNode } from 'react';
import type { ShopItemDTO } from '@/features/shop/types';
import { Image as ExpoImage } from 'expo-image';
import { CheckIcon, SnowflakeIcon } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Text, useWindowDimensions, View } from 'react-native';
import { AvatarFrame, Coin3D } from '@/components/snapvocab';
import { BouncingDots, Pressable, useSurface } from '@/components/ui';
import { useAuthStore } from '@/features/auth/use-auth-store';
import { isEquippable, isStackable } from '@/features/shop/types';
import { freezeCapacity, shopItemTitle } from '@/features/shop/utils/item-presentation';
import { cn } from '@/lib/utils';
import { CardFrameThumb } from './card-frame-thumb';
import { SHOP_TYPE_LABEL } from './shop-category-tabs';

type CardItem = Pick<
  ShopItemDTO,
  'type' | 'code' | 'name' | 'iconUrl' | 'config' | 'quantity' | 'equipped'
>;

const ARTWORK_BG = {
  AVATAR_FRAME: 'bg-amber-50 dark:bg-amber-400/10',
  CARD_FRAME: 'bg-rose-50 dark:bg-rose-400/10',
  XP_BOOSTER: 'bg-emerald-50 dark:bg-emerald-400/10',
  STREAK_FREEZE: 'bg-sky-50 dark:bg-sky-400/10',
} as const;

/** Item artwork: avatar frames on the learner's own avatar (Snapy fallback), card frames on a mini card, otherwise icon or bundled art. */
export function ItemArtwork({
  item,
  size = 76,
  onFrameError,
}: {
  item: Omit<CardItem, 'quantity' | 'equipped'>;
  size?: number;
  onFrameError?: () => void;
}) {
  const avatarUrl = useAuthStore(s => s.user?.avatarUrl);
  // A signed icon URL can expire or 404: fall back to the bundled art instead of a blank tile.
  const [iconFailed, setIconFailed] = React.useState(false);
  if (item.type === 'STREAK_FREEZE' && (!item.iconUrl || iconFailed)) {
    return <SnowflakeIcon size={size} color="#0284C7" />;
  }
  if (item.type === 'CARD_FRAME') {
    return (
      <CardFrameThumb
        frameUrl={item.config?.frameUrl}
        height={size + 12}
        onFrameError={onFrameError}
      />
    );
  }
  if (item.type === 'AVATAR_FRAME') {
    return (
      <AvatarFrame
        frameUrl={item.config?.frameUrl}
        avatarUri={avatarUrl}
        avatarSource={require('../../assets/images/snapy-happy.png')}
        size={size + 12}
        onFrameError={onFrameError}
      />
    );
  }
  const fallback = require('../../assets/images/shop/icon1_clean.png');
  return (
    <ExpoImage
      source={item.iconUrl && !iconFailed ? { uri: item.iconUrl } : fallback}
      style={{ width: size, height: size }}
      contentFit="contain"
      cachePolicy="memory-disk"
      onError={() => setIconFailed(true)}
    />
  );
}

/** Compact collectible tile; long descriptions belong in the item's detail sheet. */
export function ItemCard({
  item,
  showType = true,
  maxQuantity,
  onPress,
  onFrameError,
  children,
}: {
  item: CardItem;
  showType?: boolean;
  maxQuantity?: number | null;
  onPress?: () => void;
  onFrameError?: () => void;
  children: ReactNode;
}) {
  const surfaceTokens = useSurface();
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = width / fontScale < 285;
  const freeze = item.type === 'STREAK_FREEZE';
  const Shell = onPress ? Pressable : View;
  return (
    <Shell
      onPress={onPress}
      style={{
        backgroundColor: surfaceTokens.surface,
        borderColor: item.equipped ? '#58CC02' : surfaceTokens.border,
      }}
      className={cn(
        'mb-4 overflow-hidden rounded-2xl border-2 border-b-4',
        singleColumn ? 'w-full' : 'w-[48%]',
        onPress && 'active:translate-y-[2px]',
      )}
    >
      <View
        style={{ height: 96 }}
        className={cn('relative items-center justify-center p-2', ARTWORK_BG[item.type])}
      >
        {isStackable(item.type) && item.quantity > 0 && (
          <View className="absolute top-2 right-2 z-10 rounded-full bg-mascot-navy px-2 py-0.5">
            <Text className="font-nunito text-[12px] font-extrabold text-white tabular-nums">
              {freeze
                ? t('shop.freeze.quantity', { quantity: item.quantity, max: freezeCapacity(item) })
                : `×${item.quantity}${maxQuantity ? `/${maxQuantity}` : ''}`}
            </Text>
          </View>
        )}
        <ItemArtwork item={item} onFrameError={onFrameError} />
      </View>

      <View className="grow justify-between gap-2.5 p-2.5 pt-2">
        <View>
          {showType && (
            <Text
              style={{ color: surfaceTokens.textMuted }}
              className="mb-1 font-inter text-[11px] font-bold"
              numberOfLines={1}
            >
              {t(SHOP_TYPE_LABEL[item.type])}
            </Text>
          )}
          <Text
            style={{
              color: surfaceTokens.text,
              minHeight: item.type === 'XP_BOOSTER' ? undefined : 38,
            }}
            className="font-nunito text-[16px] leading-tight font-black"
            numberOfLines={singleColumn ? undefined : 2}
          >
            {shopItemTitle(item, t)}
          </Text>
          {item.type === 'XP_BOOSTER' && (
            <Text
              style={{ color: surfaceTokens.textMuted }}
              className="mt-1 font-nunito text-[13px] font-bold"
            >
              {t('shopUi.duration', { minutes: item.config?.durationMinutes ?? 30 })}
            </Text>
          )}
          {freeze && (
            <Text
              style={{ color: surfaceTokens.textMuted }}
              className="mt-1 font-inter text-[13px]"
            >
              {t('shop.freeze.summary', { max: freezeCapacity(item) })}
            </Text>
          )}
        </View>
        {children}
      </View>
    </Shell>
  );
}

const ACTION_TONE = {
  primary: { box: 'border-brand-edge bg-brand active:bg-brand-pressed', text: 'text-[#17330B]' },
  secondary: { box: 'active:opacity-70', text: '' },
  done: {
    box: 'bg-primary-50 dark:bg-primary-400/15',
    text: 'text-primary-700 dark:text-primary-300',
  },
  disabled: { box: '', text: '' },
} as const;

const DISABLED_TONE = { box: 'border-disabled-edge bg-disabled', text: 'text-on-disabled' };
const interactiveTone = (tone: keyof typeof ACTION_TONE) => tone !== 'done' && tone !== 'disabled';

/** Raised action matching Home; done/disabled tones render a flat status. */
export function CardAction({
  label,
  tone,
  onPress,
  loading,
  coin,
  accessibilityLabel,
  hint,
  disabled = false,
}: {
  label?: string;
  tone: keyof typeof ACTION_TONE;
  onPress?: () => void;
  loading?: boolean;
  coin?: number;
  accessibilityLabel?: string;
  hint?: string;
  disabled?: boolean;
}) {
  // A disabled action keeps its shape and price but takes the neutral disabled tokens (opacity faded the label into dark).
  const style = disabled && interactiveTone(tone) ? DISABLED_TONE : ACTION_TONE[tone];
  const s = useSurface();
  const { i18n } = useTranslation();
  // Neutral tones sit on the area's muted surface; colored tones are fixed semantic colors.
  const neutral = tone === 'secondary' || tone === 'disabled';
  const interactive = Boolean(onPress) && interactiveTone(tone) && !disabled;
  const Shell = interactive ? Pressable : View;
  return (
    <Shell
      accessible
      accessibilityRole={interactive ? 'button' : 'text'}
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={interactive ? onPress : undefined}
      disabled={!interactive || loading || disabled}
      accessibilityState={{ disabled: !interactive || loading || disabled, busy: loading }}
      style={neutral ? { backgroundColor: s.surfaceMuted, borderColor: s.border } : undefined}
      className={cn(
        'min-h-12 items-center justify-center rounded-xl px-1 py-2',
        style.box,
        interactive && 'border-b-4 active:translate-y-[2px]',
      )}
    >
      {loading ? (
        <BouncingDots size={6} gap={4} color={tone === 'primary' ? '#17330B' : s.textMuted} />
      ) : (
        <View className="w-full items-center gap-1">
          <View className="max-w-full flex-row items-center justify-center gap-1.5">
            {tone === 'done' && <CheckIcon size={14} color="#3C8C00" />}
            {label && (
              <Text
                style={neutral ? { color: tone === 'disabled' ? s.textMuted : s.text } : undefined}
                className={cn(
                  'shrink text-center font-nunito text-[13px] font-extrabold',
                  style.text,
                )}
              >
                {label}
              </Text>
            )}
            {coin !== undefined && (
              <>
                <Coin3D size="xs" />
                <Text
                  style={neutral ? { color: s.text } : undefined}
                  className={cn(
                    'shrink font-nunito text-[13px] font-extrabold tabular-nums',
                    style.text,
                  )}
                >
                  {coin.toLocaleString(i18n.language)}
                </Text>
              </>
            )}
          </View>
          {hint && (
            <Text
              style={{ color: s.text }}
              className="text-center font-inter text-[13px] font-semibold"
            >
              {hint}
            </Text>
          )}
        </View>
      )}
    </Shell>
  );
}

/** Uses the same price, shortfall and accessible name at every purchase entry point. */
export function ShopBuyAction({
  item,
  balance,
  disabled,
  onPress,
  showBuyLabel,
}: {
  item: Pick<ShopItemDTO, 'name' | 'type' | 'config' | 'price'> & {
    blockReason?: ShopItemDTO['blockReason'];
  };
  balance?: number;
  disabled?: boolean;
  onPress: () => void;
  showBuyLabel?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const price = item.price.toLocaleString(i18n.language);
  const missing = balance === undefined ? 0 : Math.max(0, item.price - balance);
  const short = !disabled && (missing > 0 || item.blockReason === 'INSUFFICIENT_COINS');
  const hint =
    missing > 0
      ? t('shopUi.shortfall', { amount: missing.toLocaleString(i18n.language) })
      : t('shopUi.outOfCoinsTitle');
  const name = shopItemTitle(item, t);
  return (
    <CardAction
      tone={short ? 'secondary' : 'primary'}
      coin={showBuyLabel && !short ? undefined : item.price}
      label={showBuyLabel && !short ? `${t('shopUi.actionBuy')} ${price} Coin` : undefined}
      hint={short ? hint : undefined}
      accessibilityLabel={
        short ? `${name}. ${price} Coin. ${hint}` : t('shopUi.buyItem', { name, price })
      }
      disabled={disabled}
      onPress={onPress}
    />
  );
}

export type ShopItemCardProps = {
  item: ShopItemDTO;
  onPress: (item: ShopItemDTO) => void;
  onPreview?: (item: ShopItemDTO) => void;
  userCoins: number;
  showType?: boolean;
  purchaseDisabled?: boolean;
};

/** Shop variant: card body previews cosmetics; the button buys, equips, or shows status. */
export const ShopItemCard = React.memo(
  ({ item, onPress, onPreview, userCoins, showType, purchaseDisabled }: ShopItemCardProps) => {
    const { t } = useTranslation();
    const isCosmetic = isEquippable(item.type);

    return (
      <ItemCard
        item={item}
        showType={showType}
        maxQuantity={item.config?.maxQuantity}
        onPress={() => (onPreview ? onPreview(item) : onPress(item))}
      >
        {item.equipped ? (
          <CardAction tone="done" label={t('shopUi.actionEquipped')} />
        ) : isCosmetic && item.owned ? (
          <CardAction
            tone="primary"
            label={t('shopUi.actionEquip')}
            onPress={() => onPress(item)}
          />
        ) : isStackable(item.type) && item.blockReason === 'MAX_QUANTITY_REACHED' ? (
          <CardAction tone="disabled" label={t('shopUi.actionMaxed')} />
        ) : (
          <ShopBuyAction
            item={item}
            balance={userCoins}
            disabled={purchaseDisabled}
            onPress={() => onPress(item)}
          />
        )}
      </ItemCard>
    );
  },
);
