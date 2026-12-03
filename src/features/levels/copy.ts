import { translate } from '@/lib/i18n';

/** "Người học chăm", or "Cấp 7" for a level without a title (`levels.title` is nullable). */
export function levelTitle(level: { levelNumber: number; title: string | null }): string {
  return level.title?.trim() || translate('progressUx.levelNumber', { count: level.levelNumber });
}
