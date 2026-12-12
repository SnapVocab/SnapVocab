import type { ButtonVariant } from '../button';
import type { DialogButton } from './popup-store';

/** How long a success stays when nobody taps it. Errors and notices have no timer: they wait for "Đóng" / "OK". */
export const SUCCESS_DURATION = {
  /** A quick, repeated action (save a word, copy a code). */
  pop: 1200,
  /** A whole task done (profile saved). */
  popup: 1800,
};

/**
 * "Lưu hồ sơ thất bại. Vui lòng thử lại." → title "Lưu hồ sơ thất bại." + body "Vui lòng thử lại.",
 * so the one-string messages in vi.json read as a popup without new keys.
 */
export function splitMessage(text: string): [string, string | undefined] {
  const at = text.indexOf('. ');
  if (at < 0) return [text, undefined];
  return [text.slice(0, at + 1), text.slice(at + 2).trim() || undefined];
}

/** The first action leads (red when it destroys something), further actions follow, cancel sits last. */
export function orderButtons(
  buttons: DialogButton[],
): { button: DialogButton; variant: ButtonVariant }[] {
  const actions = buttons.filter(button => button.style !== 'cancel');
  const cancels = buttons.filter(button => button.style === 'cancel');
  return [
    ...actions.map((button, i) => ({
      button,
      variant: (i === 0
        ? button.style === 'destructive'
          ? 'danger'
          : 'primary'
        : 'secondary') as ButtonVariant,
    })),
    ...cancels.map(button => ({ button, variant: 'ghost' as ButtonVariant })),
  ];
}
