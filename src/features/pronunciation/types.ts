export type PhonemeScoreDto = {
  phoneme: string;
  durationMs?: number | null;
  offsetMs?: number | null;
  candidates?: { phoneme: string; score: number }[];
  accuracyScore: number;
};

export type WordResultDto = {
  word: string;
  syllables?: { syllable: string; accuracyScore: number }[];
  accuracyScore: number;
  errorType: string;
  phonemes: PhonemeScoreDto[];
};

export type PronunciationAssessResponse = {
  recognitionStatus: string;
  prosodyScore?: number | null;
  durationMs?: number | null;
  displayText: string;
  referenceText: string;
  isSentence: boolean;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  pronScore: number;
  displayScore: number;
  errorType: string;
  snr: number | null;
  words: WordResultDto[];
  phonemes: PhonemeScoreDto[];
  xpAwarded: number;
  feedbackVi: string;
};

export type LessonSummaryDto = {
  id: number;
  code: string;
  title: string;
  targetPhonemes: string[];
  tipVi: string;
  sortOrder: number;
  totalItems: number;
  completedItems: number;
  bestScore: number | null;
  passed: boolean;
};

export type UnitDto = {
  id: number;
  code: string;
  title: string;
  description: string;
  sortOrder: number;
  lessons: LessonSummaryDto[];
};

export type CurriculumResponse = {
  totalUnits: number;
  totalLessons: number;
  completedLessons: number;
  totalPassedAttempts: number;
  units: UnitDto[];
};

export type LessonItemDto = {
  itemId: number | null;
  text: string;
  ipa: string;
  meaningVi: string;
  itemType: 'WORD' | 'SENTENCE' | string;
  wordId: number | null;
  bestScore: number | null;
  passed: boolean;
  curated: boolean;
};

export type LessonItemsPageResponse = {
  lessonId: number;
  lessonCode: string;
  lessonTitle: string;
  unitTitle: string;
  targetPhonemes: string[];
  tipVi: string;
  page: number;
  size: number;
  hasMore: boolean;
  items: LessonItemDto[];
};

export type LessonSetDto = {
  setIndex: number;
  curated: boolean;
  totalItems: number;
  completedItems: number;
  passed: boolean;
  previewWords: string[];
};

export type LessonSetsResponse = {
  lessonId: number;
  lessonCode: string;
  lessonTitle: string;
  unitTitle: string;
  targetPhonemes: string[];
  tipVi: string;
  completedSets: number;
  totalSets: number;
  sets: LessonSetDto[];
};

export type WeakPhonemeDto = {
  phoneme: string;
  avgScore: number;
  attemptsCount: number;
  suggestedLessonId: number | null;
  suggestedLessonTitle: string | null;
};

export type DailyWordDto = {
  text: string;
  ipa: string;
  meaningVi: string;
  wordId: number | null;
  lessonId: number | null;
  reason: string;
  doneToday: boolean;
  bestScore: number | null;
};

export type DailyFocusResponse = {
  date: string;
  doneCount: number;
  totalCount: number;
  weakPhonemes: WeakPhonemeDto[];
  words: DailyWordDto[];
};
