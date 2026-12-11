import type { ImageSourcePropType } from 'react-native';
import type { DialogButton, DialogPopup, PopupIcon, PopupKind, ToastPopup } from './popup-store';
import * as React from 'react';
import {
  Easing,
  Image,
  Modal,
  Pressable,
  Animated as RNAnimated,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { translate } from '@/lib/i18n';
import { Button } from '../button';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CheckIcon,
  CloseIcon,
  InfoIcon,
  XCircleIcon,
} from '../icons';
import { useColorMode, useSurface } from '../surface';
import { Text } from '../text';
import { orderButtons, splitMessage, SUCCESS_DURATION } from './popup-rules';
import { closeDialog, hideToast, usePopupStore } from './popup-store';

type Tone = {
  icon: PopupIcon;
  color: string;
  tile: string;
  border: string;
  edge: string;
};

const TONES: Record<PopupKind, { light: Tone; dark: Tone }> = {
  success: {
    light: {
      icon: CheckCircleIcon,
      color: '#16A34A',
      tile: '#DCFCE7',
      border: '#BBF7D0',
      edge: '#86EFAC',
    },
    dark: {
      icon: CheckCircleIcon,
      color: '#4ADE80',
      tile: 'rgba(34, 197, 94, 0.16)',
      border: 'rgba(74, 222, 128, 0.35)',
      edge: 'rgba(34, 197, 94, 0.45)',
    },
  },
  error: {
    light: {
      icon: XCircleIcon,
      color: '#DC2626',
      tile: '#FEE2E2',
      border: '#FECACA',
      edge: '#FCA5A5',
    },
    dark: {
      icon: XCircleIcon,
      color: '#F87171',
      tile: 'rgba(239, 68, 68, 0.16)',
      border: 'rgba(248, 113, 113, 0.38)',
      edge: 'rgba(239, 68, 68, 0.50)',
    },
  },
  info: {
    light: {
      icon: InfoIcon,
      color: '#0B8FCE',
      tile: '#E8F7FE',
      border: '#A7E2FB',
      edge: '#7CD3F9',
    },
    dark: {
      icon: InfoIcon,
      color: '#7CD3F9',
      tile: 'rgba(28, 176, 246, 0.16)',
      border: 'rgba(124, 211, 249, 0.35)',
      edge: 'rgba(28, 176, 246, 0.45)',
    },
  },
  warning: {
    light: {
      icon: AlertTriangleIcon,
      color: '#D97706',
      tile: '#FEF3C7',
      border: '#FDE68A',
      edge: '#FCD34D',
    },
    dark: {
      icon: AlertTriangleIcon,
      color: '#FCD34D',
      tile: 'rgba(245, 158, 11, 0.16)',
      border: 'rgba(252, 211, 77, 0.35)',
      edge: 'rgba(245, 158, 11, 0.45)',
    },
  },
};

/** Snapy's mood and the small mark on its circle, per message kind. */
const MESSAGE_FACE: Record<ToastPopup['kind'], { snapy: ImageSourcePropType; mark: PopupIcon }> = {
  success: { snapy: require('../../../assets/images/snapy-happy.png'), mark: CheckIcon },
  error: { snapy: require('../../../assets/images/snapy-curious.png'), mark: CloseIcon },
  info: { snapy: require('../../../assets/images/snapy-reading.png'), mark: InfoIcon },
};

/** Mounted once at the root: every success / error message and every confirm dialog of the app. */
export function PopupHost() {
  const toast = usePopupStore(state => state.toast);
  const dialog = usePopupStore(state => state.dialogs[0] ?? null);
  const pop = toast?.kind === 'success' && !toast.big ? toast : null;
  // Waits for an open confirm dialog to close: two RN Modals presented at once misbehave on iOS.
  const message = toast && !pop && !dialog ? toast : null;

  return (
    <>
      <DialogModal dialog={dialog} />
      <MessageModal toast={message} />
      {pop && <SuccessPop key={pop.id} toast={pop} />}
    </>
  );
}

/** Keeps the last value while the modal fades out, so the card does not go blank mid-fade. */
function useLastShown<T>(value: T | null) {
  const [shown, setShown] = React.useState(value);
  if (value && value !== shown) setShown(value);
  return shown;
}

function useAutoClose(id: number | undefined, ms: number) {
  React.useEffect(() => {
    if (id === undefined) return;
    const timer = setTimeout(() => hideToast(id), ms);
    return () => clearTimeout(timer);
  }, [id, ms]);
}

/** A quick action went through: a small card mid-screen that never takes a tap and goes by itself. */
function SuccessPop({ toast }: { toast: ToastPopup }) {
  const surface = useSurface();
  const tone = TONES.success[useColorMode()];
  const reduceMotion = useReducedMotion();
  const enter = React.useRef(new RNAnimated.Value(reduceMotion ? 1 : 0)).current;
  useAutoClose(toast.id, SUCCESS_DURATION.pop);

  React.useEffect(() => {
    // No haptics: learners found a vibration on every message intrusive.
    if (!reduceMotion)
      RNAnimated.timing(enter, {
        toValue: 1,
        duration: 160,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
  }, [enter, reduceMotion]);

  return (
    <View pointerEvents="none" style={styles.popLayer}>
      <RNAnimated.View
        testID="popup-pop"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.shadow,
          {
            opacity: enter,
            transform: [
              { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
            ],
            backgroundColor: surface.surface,
            borderColor: tone.border,
            borderBottomColor: tone.edge,
          },
        ]}
        className="max-w-[260px] min-w-[160px] items-center gap-2 rounded-3xl border-2 border-b-4 px-5 py-4"
      >
        <View
          className="size-11 items-center justify-center rounded-full"
          style={{ backgroundColor: tone.tile }}
        >
          <CheckIcon size={24} color={tone.color} />
        </View>
        <Text
          className="text-center font-nunito text-[15px]/5 font-extrabold"
          style={{ color: surface.text }}
        >
          {toast.title}
        </Text>
      </RNAnimated.View>
    </View>
  );
}

/** A whole task done (closes by itself), or an error / notice that waits for "Đóng" / "OK". */
function MessageModal({ toast }: { toast: ToastPopup | null }) {
  const shown = useLastShown(toast);
  useAutoClose(toast?.kind === 'success' ? toast.id : undefined, SUCCESS_DURATION.popup);

  const close = () => {
    if (toast) hideToast(toast.id);
  };

  return (
    <Modal
      visible={!!toast}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={close}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          testID="popup-message-backdrop"
          style={StyleSheet.absoluteFill}
          className="bg-black/50"
          onPress={close}
          accessible={false}
        />
        {shown && <MessageCard key={shown.id} toast={shown} onClose={close} />}
      </View>
    </Modal>
  );
}

function MessageCard({ toast, onClose }: { toast: ToastPopup; onClose: () => void }) {
  const surface = useSurface();
  const tone = TONES[toast.kind][useColorMode()];
  const face = MESSAGE_FACE[toast.kind];
  const Mark = face.mark;
  const reduceMotion = useReducedMotion();
  const isSuccess = toast.kind === 'success';
  const [title, message] = toast.message ? [toast.title, toast.message] : splitMessage(toast.title);
  const edgeColor = surface.isDark ? '#4A535F' : '#CDD0DA';

  // The bar empties as the success popup's time runs out.
  const left = React.useRef(new RNAnimated.Value(1)).current;
  React.useEffect(() => {
    if (isSuccess && !reduceMotion)
      RNAnimated.timing(left, {
        toValue: 0,
        duration: SUCCESS_DURATION.popup,
        easing: Easing.linear,
        useNativeDriver: true,
      }).start();
  }, [isSuccess, left, reduceMotion]);

  const content = (
    <>
      <View
        className="mb-3 size-[104px] items-center justify-center self-center rounded-full border-2"
        style={{ backgroundColor: tone.tile, borderColor: tone.border }}
      >
        <Image source={face.snapy} style={styles.snapy} resizeMode="contain" accessible={false} />
        <View
          className="absolute right-0 bottom-0.5 size-[34px] items-center justify-center rounded-full border-[3px]"
          style={{ backgroundColor: tone.color, borderColor: surface.surface }}
        >
          <Mark size={18} color={surface.surface} />
        </View>
      </View>
      <Text
        accessibilityRole="header"
        className="text-center font-nunito text-[20px]/7 font-black"
        style={{ color: surface.text }}
      >
        {title}
      </Text>
      {!!message && (
        <Text
          className="mt-1.5 text-center font-inter text-[14px]/5.5"
          style={{ color: surface.textMuted }}
        >
          {message}
        </Text>
      )}
    </>
  );

  const cardStyle = {
    backgroundColor: surface.surface,
    borderColor: surface.border,
    borderBottomColor: edgeColor,
  };
  const cardClass =
    'w-full max-w-[340px] overflow-hidden rounded-3xl border-2 border-b-4 px-5 pt-6 pb-5';

  if (isSuccess) {
    return (
      <Pressable
        testID="popup-message"
        onPress={onClose}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityHint={translate('popup.tap_to_close')}
        style={cardStyle}
        className={cardClass}
      >
        {content}
        <Text
          className="mt-3.5 text-center font-inter text-[12px] font-semibold"
          style={{ color: surface.textMuted }}
        >
          {translate('popup.tap_to_close')}
        </Text>
        {!reduceMotion && (
          <RNAnimated.View
            style={[styles.timeBar, { backgroundColor: tone.color, transform: [{ scaleX: left }] }]}
          />
        )}
      </Pressable>
    );
  }

  return (
    <View
      testID="popup-message"
      accessibilityViewIsModal
      accessibilityLiveRegion="assertive"
      style={cardStyle}
      className={cardClass}
    >
      {content}
      <Button
        testID="popup-message-close"
        variant="primary"
        label={translate(toast.kind === 'error' ? 'popup.close' : 'popup.ok')}
        textClassName="font-nunito"
        className="mt-5"
        onPress={onClose}
      />
    </View>
  );
}

function DialogModal({ dialog }: { dialog: DialogPopup | null }) {
  const shown = useLastShown(dialog);

  const press = (button: DialogButton) => {
    if (!dialog) return;
    closeDialog(dialog.id);
    button.onPress?.();
  };

  // Back / tapping outside means "cancel" when there is a cancel button, otherwise only a cancelable dialog closes.
  const dismiss = () => {
    if (!dialog) return;
    const cancel = dialog.buttons.find(button => button.style === 'cancel');
    if (cancel) press(cancel);
    else if (dialog.cancelable) closeDialog(dialog.id);
  };

  return (
    <Modal
      visible={!!dialog}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          testID="popup-dialog-backdrop"
          style={StyleSheet.absoluteFill}
          className="bg-black/50"
          onPress={dismiss}
          accessible={false}
        />
        {shown && (
          <DialogCard
            key={shown.id}
            kind={shown.kind}
            title={shown.title}
            message={shown.message}
            icon={shown.icon}
          >
            <View className="mt-5 w-full gap-2.5">
              {orderButtons(shown.buttons).map(({ button, variant }, index) => (
                <Button
                  // eslint-disable-next-line react/no-array-index-key -- labels may repeat; the list never reorders.
                  key={index}
                  variant={variant}
                  label={button.text}
                  textClassName={
                    variant === 'secondary' && button.style === 'destructive'
                      ? 'font-nunito text-danger-600 dark:text-[#F2A0A0]'
                      : 'font-nunito'
                  }
                  onPress={() => press(button)}
                />
              ))}
            </View>
          </DialogCard>
        )}
      </View>
    </Modal>
  );
}

type DialogCardProps = {
  kind: PopupKind;
  title: string;
  message?: string;
  icon?: PopupIcon;
  children?: React.ReactNode;
};

function DialogCard({ kind, title, message, icon, children }: DialogCardProps) {
  const surface = useSurface();
  const tone = TONES[kind][useColorMode()];
  const Icon = icon ?? tone.icon;
  const edgeColor = surface.isDark ? '#4A535F' : '#CDD0DA';

  return (
    // Stands still: the modal's fade is the only motion (a spring scale read as the card bobbing).
    <View
      accessibilityViewIsModal
      style={[
        {
          backgroundColor: surface.surface,
          borderColor: surface.border,
          borderBottomColor: edgeColor,
        },
      ]}
      className="w-full max-w-[340px] rounded-3xl border-2 border-b-4 p-5"
    >
      <View className="flex-row items-center gap-3">
        <View
          className="size-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: tone.tile }}
        >
          <Icon size={22} color={tone.color} />
        </View>
        <Text
          className="flex-1 font-nunito text-[18px]/6 font-black"
          style={{ color: surface.text }}
        >
          {title}
        </Text>
      </View>
      {!!message && (
        <Text className="mt-2.5 font-inter text-[14px]/5.5" style={{ color: surface.textMuted }}>
          {message}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  popLayer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 24,
    paddingHorizontal: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadow: {
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  snapy: { width: 88, height: 88 },
  timeBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    transformOrigin: 'left',
  },
});
