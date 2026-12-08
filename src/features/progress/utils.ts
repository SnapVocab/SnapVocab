import type { HistoryPeriod, ProgressSummaryDTO } from './types';

/**
 * SRS metrics (learned/reviewing/mastered/due) are real: study reviews write `fsrs_records`, and `dueCount`
 * compares in UTC since TD-NOTIF-01 (learn_ui.md DEP-LEARN-04). False hides them, for a build without SRS.
 */
export const SRS_ENABLED = true;

/** Non-overlapping split (mastered ⊂ learned): new + learning/reviewing + mastered = total. */
export function deriveVocabularySegments(
  summary?: Pick<ProgressSummaryDTO, 'totalWords' | 'learnedCount' | 'masteredCount'> | null,
) {
  const totalWords = summary?.totalWords ?? 0;
  const learnedCount = summary?.learnedCount ?? 0;
  const masteredCount = summary?.masteredCount ?? 0;
  const newCount = Math.max(0, totalWords - learnedCount);
  const learningAndReviewingCount = Math.max(0, learnedCount - masteredCount);

  return {
    totalWords,
    learnedCount,
    newCount,
    learningAndReviewingCount,
    masteredCount,
    isValidSum: newCount + learningAndReviewingCount + masteredCount === totalWords,
  };
}

/** "2026-10-06" (or an ISO timestamp) -> "06/10/2026". Unparseable input is returned as-is. */
export function formatDate(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : iso;
}

/** "04/11 – 03/12/2026": the year is written once when both ends share it. */
export function formatRange(from: string, to: string) {
  const start = formatDate(from);
  return `${from.slice(0, 4) === to.slice(0, 4) ? start.slice(0, 5) : start} – ${formatDate(to)}`;
}

/** Today's date in Asia/Ho_Chi_Minh, the zone the backend buckets learning days in. */
export function vietnamToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * The `count` buckets of `period` that end `offset` windows before the bucket holding `today`
 * (offset 0 = the window ending today). `from` is a bucket start, as the backend aligns it;
 * `to` never passes today.
 */
export function historyWindow(
  { period, count }: { period: HistoryPeriod; count: number },
  offset: number,
  today: string,
) {
  const start = new Date(`${today}T00:00:00Z`);
  if (period === 'WEEK') {
    start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
  }
  if (period === 'MONTH') {
    start.setUTCDate(1);
  }
  const step = (date: Date, buckets: number) => {
    if (period === 'MONTH') {
      date.setUTCMonth(date.getUTCMonth() + buckets);
    }
    else {
      date.setUTCDate(date.getUTCDate() + buckets * (period === 'WEEK' ? 7 : 1));
    }
  };
  step(start, -(count * (offset + 1) - 1));
  const end = new Date(start);
  step(end, count);
  end.setUTCDate(end.getUTCDate() - 1);
  const to = end.toISOString().slice(0, 10);
  return { from: start.toISOString().slice(0, 10), to: to > today ? today : to };
}
