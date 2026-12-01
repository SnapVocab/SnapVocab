import i18n, { translate } from '@/lib/i18n';

function normalizeCode(code: string): string {
  return code.trim().toLowerCase().replace(/-/g, '_');
}

function translateOptional(key: string, fallback: string): string {
  if (i18n.exists(key)) {
    return i18n.t(key) as string;
  }
  return fallback;
}

export function localizeUnitTitle(code: string, fallback: string): string {
  if (!code)
    return fallback;
  return translateOptional(`pronunciation.units.${normalizeCode(code)}.title`, fallback);
}

export function localizeUnitDescription(code: string, fallback: string): string {
  if (!code)
    return fallback;
  return translateOptional(`pronunciation.units.${normalizeCode(code)}.description`, fallback);
}

export function localizeLessonTitle(code: string | undefined | null, fallback: string): string {
  if (!code)
    return fallback;
  return translateOptional(`pronunciation.lessons.${normalizeCode(code)}.title`, fallback);
}

export function localizeLessonTip(
  code: string | undefined | null,
  fallback?: string | null,
): string | null {
  if (!code)
    return fallback ?? null;
  const resolved = translateOptional(`pronunciation.lessons.${normalizeCode(code)}.tip`, fallback ?? '');
  return resolved || null;
}

export function localizeFeedback(displayScore: number, _fallback?: string | null): string {
  if (displayScore >= 90)
    return translate('pronunciation.feedback_excellent');
  if (displayScore >= 75)
    return translate('pronunciation.feedback_good');
  if (displayScore >= 60)
    return translate('pronunciation.feedback_fair');
  return translate('pronunciation.feedback_retry');
}
