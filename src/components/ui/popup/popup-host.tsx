import type { DialogButton, DialogPopup, PopupIcon, PopupKind, ToastPopup } from './popup-store';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { Modal, PanResponder, Pressable, Animated as RNAnimated, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { translate } from '@/lib/i18n';
import { Button } from '../button';
import { AlertTriangleIcon, CheckCircleIcon, CloseIcon, InfoIcon, XCircleIcon } from '../icons';
import { useColorMode, useSurface } from '../surface';
import { Text } from '../text';
import { orderButtons, TOAST_DURATION } from './popup-rules';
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
    light: { icon: CheckCircleIcon, color: '#16A34A', tile: '#DCFCE7', border: '#BBF7D0', edge: '#86EFAC' },
    dark: { icon: CheckCircleIcon, color: '#4ADE80', tile: 'rgba(34, 197, 94, 0.16)', border: 'rgba(74, 222, 128, 0.35)', edge: 'rgba(34, 197, 94, 0.45)' },
  },
  error: {
    light: { icon: XCircleIcon, color: '#DC2626', tile: '#FEE2E2', border: '#FECACA', edge: '#FCA5A5' },
    dark: { icon: XCircleIcon, color: '#F87171', tile: 'rgba(239, 68, 68, 0.16)', border: 'rgba(248, 113, 113, 0.38)', edge: 'rgba(239, 68, 68, 0.50)' },
  },
  info: {
    light: { icon: InfoIcon, color: '#0B8FCE', tile: '#E8F7FE', border: '#A7E2FB', edge: '#7CD3F9' },
    dark: { icon: InfoIcon, color: '#7CD3F9', tile: 'rgba(28, 176, 246, 0.16)', border: 'rgba(124, 211, 249, 0.35)', edge: 'rgba(28, 176, 246, 0.45)' },
  },
  warning: {
    light: { icon: AlertTriangleIcon, color: '#D97706', tile: '#FEF3C7', border: '#FDE68A', edge: '#FCD34D' },
    dark: { icon: AlertTriangleIcon, color: '#FCD34D', tile: 'rgba(245, 158, 11, 0.16)', border: 'rgba(252, 211, 77, 0.35)', edge: 'rgba(245, 158, 11, 0.45)' },
  },
};

const DEFAULT_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };

/** Mounted once at the root: every success / error message and every confirm dialog of the app. */
export function PopupHost() {
  const toast = usePopupStore(state => state.toast);
  const dialog = usePopupStore(state => state.dialogs[0] ?? null);
  const insets = React.use(SafeAreaInsetsContext) ?? DEFAULT_INSETS;

  return (
    <>
      <DialogModal dialog={dialog} />
      {toast && (
        <View pointerEvents="box-none" style={[styles.toastOverlay, { top: insets.top + 8 }]}>
          <ToastBanner key={toast.id} toast={toast} />
        </View>
      )}
    </>
  );
}

/** Keeps the last value while the modal fades out, so the card does not go blank mid-fade. */
function useLastShown<T>(value: T | null) {
  const [shown, setShown] = React.useState(value);
  if (value && value !== shown)
    setShown(value);
  return shown;
}

function ToastBanner({ toast }: { toast: ToastPopup }) {
  const surface = useSurface();
  const tone = TONES[toast.kind][useColorMode()];
  const Icon = tone.icon;
  const reduceMotion = useReducedMotion();

  const translateY = React.useRef(new RNAnimated.Value(reduceMotion ? 0 : -24)).current;
  const opacity = React.useRef(new RNAnimated.Value(reduceMotion ? 1 : 0)).current;

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingRef = React.useRef(TOAST_DURATION[toast.kind]);
  const startedAtRef = React.useRef<number | null>(null);
  const pausedRef = React.useRef(false);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = React.useCallback(() => {
    clearTimer();
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      hideToast(toast.id);
    }, remainingRef.current);
  }, [clearTimer, toast.id]);

  const pauseTimer = React.useCallback(() => {
    if (pausedRef.current)
      return;
    pausedRef.current = true;
    clearTimer();
    if (startedAtRef.current !== null) {
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(250, remainingRef.current - elapsed);
      startedAtRef.current = null;
    }
  }, [clearTimer]);

  const resumeTimer = React.useCallback(() => {
    if (!pausedRef.current)
      return;
    pausedRef.current = false;
    startTimer();
  }, [startTimer]);

  React.useEffect(() => {
    startTimer();
    if (!reduceMotion) {
      RNAnimated.parallel([
        RNAnimated.spring(translateY, { toValue: 0, damping: 18, stiffness: 220, useNativeDriver: true }),
        RNAnimated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    }
    if (toast.kind === 'success' || toast.kind === 'error') {
      try {
        void Haptics.notificationAsync(
          toast.kind === 'error'
            ? Haptics.NotificationFeedbackType.Error
            : Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
      catch {
        // Ignore on unsupported platforms or test runners.
      }
    }
    return clearTimer;
  }, [clearTimer, opacity, reduceMotion, startTimer, toast.kind, translateY]);

  const close = React.useCallback(() => {
    clearTimer();
    hideToast(toast.id);
  }, [clearTimer, toast.id]);

  const resetPosition = React.useCallback(() => {
    if (reduceMotion) {
      translateY.setValue(0);
      return;
    }
    RNAnimated.spring(translateY, { toValue: 0, damping: 18, stiffness: 220, useNativeDriver: true }).start();
  }, [reduceMotion, translateY]);

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, g) => g.dy < -6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderGrant: () => {
          pauseTimer();
        },
        onPanResponderMove: (_evt, g) => {
          translateY.setValue(Math.min(0, g.dy));
        },
        onPanResponderRelease: (_evt, g) => {
          if (g.dy < -28 || g.vy < -0.45) {
            close();
          }
          else {
            resetPosition();
            resumeTimer();
          }
        },
        onPanResponderTerminate: () => {
          resetPosition();
          resumeTimer();
        },
      }),
    [close, pauseTimer, resetPosition, resumeTimer, translateY],
  );

  return (
    <RNAnimated.View
      {...panResponder.panHandlers}
      style={[
        styles.toastShadow,
        {
          opacity,
          transform: [{ translateY }],
          backgroundColor: surface.surface,
          borderColor: tone.border,
          borderBottomColor: tone.edge,
        },
      ]}
      className="w-full max-w-[420px] overflow-hidden rounded-2xl border-2 border-b-4"
    >
      <Pressable
        testID="popup-toast"
        onPress={close}
        onPressIn={pauseTimer}
        onPressOut={resumeTimer}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityHint={translate('popup.close')}
        className="flex-row items-center gap-3 px-3.5 py-3 active:bg-pressed"
      >
        <View
          className="size-9 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: tone.tile }}
        >
          <Icon size={20} color={tone.color} />
        </View>

        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={2}
            className="font-nunito text-[14px]/5 font-extrabold"
            style={{ color: surface.text }}
          >
            {toast.title}
          </Text>
          {!!toast.message && (
            <Text
              numberOfLines={3}
              className="mt-0.5 font-inter text-[12.5px]/4.5 font-medium"
              style={{ color: surface.textMuted }}
            >
              {toast.message}
            </Text>
          )}
        </View>

        {toast.kind === 'error' && (
          <Pressable
            testID="popup-toast-close"
            onPress={close}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={translate('popup.close')}
            className="size-8 shrink-0 items-center justify-center rounded-lg active:bg-pressed"
          >
            <CloseIcon size={16} color={surface.textMuted} />
          </Pressable>
        )}
      </Pressable>
    </RNAnimated.View>
  );
}

function DialogModal({ dialog }: { dialog: DialogPopup | null }) {
  const shown = useLastShown(dialog);

  const press = (button: DialogButton) => {
    if (!dialog)
      return;
    closeDialog(dialog.id);
    button.onPress?.();
  };

  // Back / tapping outside means "cancel" when there is a cancel button, otherwise only a cancelable dialog closes.
  const dismiss = () => {
    if (!dialog)
      return;
    const cancel = dialog.buttons.find(button => button.style === 'cancel');
    if (cancel)
      press(cancel);
    else if (dialog.cancelable)
      closeDialog(dialog.id);
  };

  return (
    <Modal visible={!!dialog} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={dismiss}>
      <View className="flex-1 items-center justify-center px-6">
        <Pressable testID="popup-dialog-backdrop" style={StyleSheet.absoluteFill} className="bg-black/50" onPress={dismiss} accessible={false} />
        {shown && (
          <DialogCard key={shown.id} kind={shown.kind} title={shown.title} message={shown.message} icon={shown.icon}>
            <View className="mt-5 w-full gap-2.5">
              {orderButtons(shown.buttons).map(({ button, variant }, index) => (
                <Button
                  // eslint-disable-next-line react/no-array-index-key -- labels may repeat; the list never reorders.
                  key={index}
                  variant={variant}
                  label={button.text}
                  textClassName={variant === 'secondary' && button.style === 'destructive' ? 'font-nunito text-danger-600 dark:text-[#F2A0A0]' : 'font-nunito'}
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
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0.94);

  React.useEffect(() => {
    if (!reduceMotion)
      scale.value = withSpring(1, { damping: 16, stiffness: 200 });
  }, [reduceMotion, scale]);

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const edgeColor = surface.isDark ? '#4A535F' : '#CDD0DA';

  return (
    <Animated.View
      accessibilityViewIsModal
      style={[
        cardStyle,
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
        <Text className="flex-1 font-nunito text-[18px]/6 font-black" style={{ color: surface.text }}>
          {title}
        </Text>
      </View>
      {!!message && (
        <Text className="mt-2.5 font-inter text-[14px]/5.5" style={{ color: surface.textMuted }}>
          {message}
        </Text>
      )}
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toastOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 999,
    elevation: 24,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  toastShadow: {
    elevation: 8,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
});
