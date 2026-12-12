import type { NotificationItem, NotificationType } from './api';
import type { TxKeyPath } from '@/lib/i18n';
import { formatDate } from '@/features/profile/display';
import { translate } from '@/lib/i18n';

/** notification.md §2.3 as this app version knows it; anything else behaves as route = null (§5.3). */
const ROUTE_LABELS = new Map<string, TxKeyPath>([
  ['/study/select', 'notifications.open_study'],
  ['/missions', 'notifications.open_missions'],
  ['/shop', 'notifications.open_shop'],
  ['/stats', 'notifications.open_stats'],
  ['/settings', 'notifications.open_settings'],
  ['/level-progress', 'notifications.open_level'],
]);

/** UI-NOTIF-03: a reminder (review or streak) opens its screen on tap; anything else expands in place. */
export function isReminder(type: NotificationType): boolean {
  return type === 'SRS_REMINDER' || type === 'STREAK_WARNING';
}

const SCAN_RESULT_ROUTE = /^\/scan-result\?requestId=[\w-]+$/;

/**
 * Rows that open their screen on the first tap: reminders (UI-NOTIF-03) and "scan done", whose whole message is
 * "your result is ready", so expanding it first only adds a tap. Other messages expand in place.
 */
export function opensOnTap(item: Pick<NotificationItem, 'type' | 'route'>): boolean {
  if (!routeLabel(item.route)) return false;
  return isReminder(item.type) || SCAN_RESULT_ROUTE.test(item.route ?? '');
}

/** Null when the route is missing or not whitelisted: the row then never navigates. */
export function routeLabel(route: string | null): TxKeyPath | null {
  if (!route) return null;
  if (SCAN_RESULT_ROUTE.test(route)) return 'notifications.open_scan_result';
  return ROUTE_LABELS.get(route) ?? null;
}

/** §3.5: "Vừa xong", minutes, hours, days, then dd/MM/yyyy from 7 days on. */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '';
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return translate('notifications.time_just_now');
  if (minutes < 60) return translate('notifications.time_minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return translate('notifications.time_hours', { count: hours });
  const days = Math.floor(hours / 24);
  if (days < 7) return translate('notifications.time_days', { count: days });
  return formatDate(iso);
}

const DAY_KEYS = ['today', 'yesterday', 'earlier'] as const;
export type DaySection = { key: (typeof DAY_KEYS)[number]; data: NotificationItem[] };

/** Short visual label within a local-day section. TalkBack uses relativeTime. */
export function compactTime(iso: string, section: DaySection['key'], now = Date.now()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  if (section === 'earlier') return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (section === 'today' && minutes < 60) {
    return minutes < 1
      ? translate('notifications.time_compact_now')
      : translate('notifications.time_compact_minutes', { count: minutes });
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Device-local calendar days (display only). Keeps the server's newest-first order inside each section. */
export function groupByDay(items: NotificationItem[], now: Date = new Date()): DaySection[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
  const byKey: Record<DaySection['key'], NotificationItem[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };
  for (const item of items) {
    const time = new Date(item.createdAt).getTime();
    byKey[time >= today ? 'today' : time >= yesterday ? 'yesterday' : 'earlier'].push(item);
  }
  return DAY_KEYS.filter(key => byKey[key].length > 0).map(key => ({ key, data: byKey[key] }));
}
