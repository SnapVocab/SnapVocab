/* eslint-disable max-lines-per-function */
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { FsrsRating, StudyCard } from './api';
import type { CardSide } from '@/features/card-renderer/types';
import type { PracticeTarget } from '@/features/pronunciation/components/pronunciation-practice-panel';
import type { TxKeyPath } from '@/lib/i18n';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, View } from 'react-native';
import {
  BackButton,
  BouncingDots,
  Button,
  Pressable,
  SafeAreaView,
  showDialog,
  Text,
} from '@/components/ui';
import { FlameIcon, MicIcon, RotateCwIcon } from '@/components/ui/icons';
import { Snapy } from '@/components/ui/snapy';
import { useColorMode, useSurface } from '@/components/ui/surface';
import { useEquippedCardFrame } from '@/features/card-renderer/card-frame';
import { DynamicCardRenderer } from '@/features/card-renderer/dynamic-card-renderer';
import { extractTopicItemDisplay } from '@/features/learn/components/collection-detail/topic-item-utils';
import { invalidateProgress, useStreak } from '@/features/progress';
import { PronunciationQuickSheet } from '@/features/pronunciation/components/pronunciation-quick-sheet';
import { generateIdempotencyKey } from '@/features/quiz/utils/idempotency';
import { useSchema, useTopicSchema } from '@/features/template-builder/api';
import { selectTemplate } from '@/features/template-builder/select-template';
import { translate } from '@/lib/i18n';
import { invalidateStudy, useStudyQueue, useStudyToday, useSubmitStudyRating } from './api';
import { MnemonicSheet } from './components/mnemonic-sheet';
import { LeechBanner, MnemonicStrip } from './components/mnemonic-strip';
import { EXPLORE_HREF } from './today-state';
import { useSessionMnemonics } from './use-session-mnemonics';

const RATINGS: {
  value: FsrsRating;
  titleKey: TxKeyPath;
  color: string;
  /** Same hue at 300: the 600 ink sinks into the dark tinted fill. */
  darkColor: string;
  background: string;
}[] = [
  {
    value: 'AGAIN',
    titleKey: 'learn.hub.rating_again',
    color: '#E11D48',
    darkColor: '#FDA4AF',
    background: 'bg-rose-50 dark:bg-rose-950/40',
  },
  {
    value: 'HARD',
    titleKey: 'learn.hub.rating_hard',
    color: '#D97706',
    darkColor: '#FCD34D',
    background: 'bg-amber-50 dark:bg-amber-950/40',
  },
  {
    value: 'GOOD',
    titleKey: 'learn.hub.rating_good',
    color: '#059669',
    darkColor: '#6EE7B7',
    background: 'bg-emerald-50 dark:bg-emerald-950/40',
  },
  {
    value: 'EASY',
    titleKey: 'learn.hub.rating_easy',
    color: '#0284C7',
    darkColor: '#7DD3FC',
    background: 'bg-sky-50 dark:bg-sky-950/40',
  },
];

const NO_STATS = { reviewed: 0, mastered: 0, xp: 0 };

function CardPronounceButton({
  card,
  onPractice,
}: {
  card: StudyCard;
  onPractice: (target: PracticeTarget) => void;
}) {
  const surface = useSurface();
  const display = extractTopicItemDisplay(card.item);
  if (!display.word || display.word === '—') return null;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        onPractice({
          text: display.word,
          ipa: display.phonetic,
          meaningVi: display.translation,
          itemType: display.word.includes(' ') ? 'SENTENCE' : 'WORD',
        })
      }
      className="mt-1 mb-4 min-h-11 flex-row items-center justify-center gap-2 self-center rounded-full border border-line bg-surface-raised px-4 py-2 active:bg-pressed"
    >
      <MicIcon width={16} height={16} color={surface.action} />
      <Text className="font-inter text-xs font-bold text-mascot-navy dark:text-white">
        {translate('pronunciation.practice_button')}
      </Text>
    </Pressable>
  );
}

function StudyEmptyState({
  noLibrary,
  isToday,
  onExplore,
  onDone,
}: {
  noLibrary: boolean;
  isToday: boolean;
  onExplore: () => void;
  onDone: () => void;
}) {
  if (noLibrary) {
    return (
      <View className="flex-1 items-center justify-center px-7">
        <Snapy pose="welcome" animation="none" style={{ width: 112, height: 112 }} />
        <Text className="mt-5 text-center font-nunito text-2xl font-black text-mascot-navy dark:text-white">
          {translate('learn.today.empty_title')}
        </Text>
        <Text className="mt-2 max-w-sm text-center font-inter text-sm/5 text-neutral-500 dark:text-neutral-400">
          {translate('learn.today.empty_desc')}
        </Text>
        <Button
          className="mt-6 px-8"
          label={translate('learn.today.cta_explore')}
          variant="primary"
          onPress={onExplore}
        />
      </View>
    );
  }
  return (
    <View className="flex-1 items-center justify-center px-7">
      <Snapy pose="happy" animation="none" style={{ width: 112, height: 112 }} />
      <Text className="mt-5 text-center font-nunito text-2xl font-black text-mascot-navy dark:text-white">
        {translate('learn.session.empty_title')}
      </Text>
      <Text className="mt-2 max-w-sm text-center font-inter text-sm/5 text-neutral-500 dark:text-neutral-400">
        {translate(isToday ? 'learn.session.empty_today_desc' : 'learn.session.empty_scope_desc')}
      </Text>
      <Button
        className="mt-6 px-8"
        label={translate('learn.session.done')}
        variant="primary"
        onPress={onDone}
      />
    </View>
  );
}

/**
 * One study session. Without a collection/topic it is the Learn tab's session across the whole library
 * (learn_ui.md §9.1); the header tracks this session, not a daily quota.
 */
export function StudySessionScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{
    collectionId?: string;
    collectionName?: string;
    topicId?: string;
    topicName?: string;
  }>();
  const collectionId = params.collectionId ? Number(params.collectionId) : undefined;
  const topicId = params.topicId ? Number(params.topicId) : undefined;
  const isToday = !collectionId && !topicId;
  const scope = React.useMemo(() => ({ collectionId, topicId }), [collectionId, topicId]);

  const queueQuery = useStudyQueue(scope);
  const submitRating = useSubmitStudyRating();
  const today = useStudyToday();
  const streak = useStreak().data?.currentStreak;
  const [removedCardIds, setRemovedCardIds] = React.useState<Set<number>>(() => new Set());
  const [side, setSide] = React.useState<CardSide>('FRONT');
  const { frameUrl, onFrameError } = useEquippedCardFrame();
  // A framed card is 3:4 and shrinks to the height left between the header and the answer button.
  const [frameAreaHeight, setFrameAreaHeight] = React.useState(0);
  const [stats, setStats] = React.useState(NO_STATS);
  const ratingKey = React.useRef<{ topicItemId: number; key: string } | null>(null);
  const mnemonics = useSessionMnemonics();
  const pronSheetRef = React.useRef<BottomSheetModal>(null);
  const [pronTarget, setPronTarget] = React.useState<PracticeTarget | null>(null);

  // Learn and Home refresh once when the learner leaves, not after every card.
  React.useEffect(
    () => () => {
      void invalidateStudy(queryClient);
      void invalidateProgress(queryClient);
    },
    [queryClient],
  );

  const allCards = queueQuery.data?.cards ?? [];
  const cards = allCards.filter(card => !removedCardIds.has(card.item.topicItemId));
  const [showRatingGuide, setShowRatingGuide] = React.useState(false);
  const currentCard = cards[0];
  const total = allCards.length;
  const done = total - cards.length;
  const finished = total > 0 && !currentCard;

  // At the end, today's numbers decide whether to offer the next session.
  React.useEffect(() => {
    if (finished) void invalidateStudy(queryClient);
  }, [finished, queryClient]);

  const { data: topicSchema, isLoading: isTopicSchemaLoading } = useTopicSchema(
    currentCard?.topicId,
  );
  const { data: fullSchema, isLoading: isFullSchemaLoading } = useSchema(topicSchema?.schemaId);
  const template = selectTemplate(fullSchema?.templates, topicSchema?.activeTemplateId);

  const dropCard = (topicItemId: number) => {
    setRemovedCardIds(previous => new Set(previous).add(topicItemId));
    setSide('FRONT');
  };

  const handleRate = async (rating: FsrsRating) => {
    if (!currentCard || submitRating.isPending) return;
    const topicItemId = currentCard.item.topicItemId;
    // One key per card on screen: tapping again after a lost response replays the rating the server already took.
    if (ratingKey.current?.topicItemId !== topicItemId)
      ratingKey.current = { topicItemId, key: generateIdempotencyKey() };
    try {
      const result = await submitRating.mutateAsync({
        ...scope,
        topicItemId,
        rating,
        idempotencyKey: ratingKey.current.key,
      });
      mnemonics.onRated(currentCard, result);
      setStats(s => ({
        reviewed: s.reviewed + 1,
        mastered: s.mastered + (result.becameMastered ? 1 : 0),
        xp: s.xp + result.xpAwarded,
      }));
      dropCard(topicItemId);
    } catch (error: any) {
      if (error?.response?.data?.error === 'DAILY_QUOTA_REACHED') {
        // A collection's allowance may have changed on another topic or device.
        showDialog({
          title: translate('study_limits.quota_title'),
          message: translate('study_limits.quota_desc'),
          kind: 'warning',
        });
        dropCard(topicItemId);
      } else {
        showDialog({
          title: translate('learn.session.save_error_title'),
          message: translate('learn.session.save_error_desc'),
          kind: 'error',
        });
      }
    }
  };

  const startNextSession = async () => {
    const result = await queueQuery.refetch();
    if (result.data) {
      setRemovedCardIds(new Set());
      setStats(NO_STATS);
      setSide('FRONT');
      setShowRatingGuide(false);
    }
  };

  const title = params.topicName || params.collectionName || translate('learn.session.today_title');
  const schemaLoading = Boolean(currentCard && (isTopicSchemaLoading || isFullSchemaLoading));
  const noLibrary = isToday && today.data?.totalWords === 0;

  if (queueQuery.isLoading) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1 }}
        className="flex-1 bg-background"
      >
        <View className="flex-1 items-center justify-center px-8">
          <Snapy pose="tap_trung" animation="idle" style={{ width: 120, height: 120 }} />
          <ActivityIndicator size="large" color="#16A34A" className="mt-4" />
          <Text className="mt-4 font-nunito text-lg font-black text-mascot-navy dark:text-white">
            {translate('learn.session.loading')}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (queueQuery.isError) {
    return (
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={{ flex: 1 }}
        className="flex-1 items-center justify-center bg-background p-6"
      >
        <Snapy pose="bat_ngo" animation="none" style={{ width: 112, height: 112 }} />
        <Text className="mt-4 text-center font-nunito text-lg font-black text-mascot-navy dark:text-white">
          {translate('learn.session.queue_error')}
        </Text>
        <Button
          className="mt-5 px-6"
          label={translate('learn.session.retry')}
          variant="primary"
          onPress={() => void queueQuery.refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={{ flex: 1 }}
      className="flex-1 bg-background"
    >
      <View className="bg-surface px-4 pt-2 pb-4">
        <View className="flex-row items-center gap-3">
          <BackButton onPress={() => router.back()} className="mr-0.5" />
          <View className="flex-1">
            <Text
              className="font-nunito text-lg font-black text-mascot-navy dark:text-white"
              numberOfLines={1}
            >
              {title}
            </Text>
            {total > 0 && (
              <Text className="mt-0.5 font-inter text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                {translate('learn.session.progress', { done, total })}
              </Text>
            )}
          </View>
          {/* design.md §10.3: the streak stays visible during a session. */}
          {streak !== undefined && (
            <View
              className="flex-row items-center gap-1"
              accessibilityLabel={translate('learn.session.streak', { count: streak })}
            >
              <FlameIcon color={streak >= 1 ? '#F97316' : '#A1A1AA'} width={18} height={18} />
              <Text className="font-nunito text-sm font-black text-mascot-navy dark:text-white">
                {streak}
              </Text>
            </View>
          )}
        </View>
        {total > 0 && (
          <View className="mt-3 h-3 overflow-hidden rounded-full border border-emerald-100 bg-emerald-50 dark:border-emerald-900 dark:bg-neutral-800">
            <View
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(done / total) * 100}%` }}
            />
          </View>
        )}
      </View>

      {mnemonics.prompt && (
        <LeechBanner
          forgetCount={mnemonics.prompt.forgetCount}
          onOpen={mnemonics.openPrompt}
          onDismiss={mnemonics.dismissPrompt}
        />
      )}

      {currentCard ? (
        <>
          <View className="flex-1 justify-center px-4 py-3">
            {isToday && (
              <Text
                className="mb-2 font-inter text-xs font-bold text-neutral-400"
                numberOfLines={1}
              >
                {currentCard.collectionName}
              </Text>
            )}
            {schemaLoading ? (
              <View className="items-center py-12">
                <ActivityIndicator color="#16A34A" />
              </View>
            ) : frameUrl ? (
              <View
                className="flex-1 justify-center"
                onLayout={e => setFrameAreaHeight(e.nativeEvent.layout.height)}
              >
                {frameAreaHeight > 0 && (
                  <DynamicCardRenderer
                    key={currentCard.item.topicItemId}
                    template={template}
                    schema={topicSchema || fullSchema}
                    data={currentCard.item}
                    side={side}
                    onFlip={setSide}
                    isInteractive
                    minHeight={400}
                    frameUrl={frameUrl}
                    maxHeight={frameAreaHeight}
                    onFrameError={onFrameError}
                  />
                )}
              </View>
            ) : (
              <DynamicCardRenderer
                key={currentCard.item.topicItemId}
                template={template}
                schema={topicSchema || fullSchema}
                data={currentCard.item}
                side={side}
                onFlip={setSide}
                isInteractive
                minHeight={400}
              />
            )}
            {side === 'FRONT' && !schemaLoading && (
              <Pressable
                onPress={() => setSide('BACK')}
                className="mt-3 flex-row items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-emerald-200 border-b-emerald-400 bg-emerald-50 py-3.5 active:translate-y-px dark:border-emerald-900 dark:border-b-emerald-950 dark:bg-emerald-950/50"
              >
                <RotateCwIcon width={17} height={17} color="#64748B" />
                <Text className="font-nunito font-black text-emerald-800 dark:text-emerald-200">
                  {translate('learn.session.show_answer')}
                </Text>
              </Pressable>
            )}
          </View>
          <View className="bg-surface px-4 pt-3 pb-5">
            {side === 'BACK' ? (
              <>
                <CardPronounceButton
                  card={currentCard}
                  onPractice={target => {
                    setPronTarget(target);
                    pronSheetRef.current?.present();
                  }}
                />
                <CardMnemonic card={currentCard} mnemonics={mnemonics} />
                <StudyRatingControls
                  isPending={submitRating.isPending}
                  onRate={handleRate}
                  showGuide={showRatingGuide}
                  onToggleGuide={() => setShowRatingGuide(value => !value)}
                />
              </>
            ) : (
              <Text className="text-center font-inter text-xs font-semibold text-neutral-400">
                {translate('learn.session.rate_prompt')}
              </Text>
            )}
          </View>
        </>
      ) : finished ? (
        <SessionSummary
          stats={stats}
          next={
            isToday
              ? today.isFetching
                ? 0
                : (today.data?.sessionCount ?? 0)
              : // Scoped queues carry no totals: a full session means there may be more.
                stats.reviewed >= (queueQuery.data?.limit ?? Infinity)
                ? -1
                : 0
          }
          onNext={startNextSession}
          onDone={() => router.back()}
        />
      ) : (
        <StudyEmptyState
          noLibrary={noLibrary}
          isToday={isToday}
          onExplore={() => router.replace(EXPLORE_HREF)}
          onDone={() => router.back()}
        />
      )}
      <MnemonicSheet {...mnemonics.sheet} />
      <PronunciationQuickSheet
        ref={pronSheetRef}
        target={pronTarget}
        onDismiss={() => setPronTarget(null)}
      />
    </SafeAreaView>
  );
}

type SummaryProps = {
  stats: typeof NO_STATS;
  /** Cards in the next session; -1 = more may exist but the count is unknown; 0 = nothing left. */
  next: number;
  onNext: () => void;
  onDone: () => void;
};

/** learn_ui.md §9.1: rewards live here, after the learning, each with its source (design.md §10.1). */
function SessionSummary({ stats, next, onNext, onDone }: SummaryProps) {
  return (
    <View className="flex-1 items-center justify-center px-7">
      <Snapy pose="proud" animation="bounce_in" style={{ width: 112, height: 112 }} />
      <Text className="mt-5 text-center font-nunito text-2xl font-black text-mascot-navy dark:text-white">
        {translate('learn.session.summary_title')}
      </Text>
      <Text className="mt-2 text-center font-inter text-sm text-neutral-500 dark:text-neutral-400">
        {translate('learn.session.summary_cards', { count: stats.reviewed })}
      </Text>
      {stats.mastered > 0 && (
        <Text className="mt-1 text-center font-inter text-sm font-bold text-reward-700">
          {translate('learn.session.summary_mastered', { count: stats.mastered })}
        </Text>
      )}
      {stats.xp > 0 && (
        <Text className="mt-1 text-center font-inter text-sm font-bold text-reward-700">
          {translate('learn.session.summary_xp', { xp: stats.xp, count: stats.reviewed })}
        </Text>
      )}
      <View className="mt-6 w-full max-w-sm gap-2">
        {next !== 0 ? (
          <>
            <Button
              label={
                next > 0
                  ? translate('learn.session.next_count', { count: next })
                  : translate('learn.session.next')
              }
              variant="primary"
              onPress={onNext}
            />
            <Button
              label={translate('learn.session.back_to_learn')}
              variant="ghost"
              onPress={onDone}
            />
          </>
        ) : (
          <Button label={translate('learn.session.done')} variant="primary" onPress={onDone} />
        )}
      </View>
    </View>
  );
}

/** The back of a card: its mnemonic or, for a leech, the offer to make one. */
function CardMnemonic({
  card,
  mnemonics,
}: {
  card: StudyCard;
  mnemonics: ReturnType<typeof useSessionMnemonics>;
}) {
  const strip = mnemonics.stripFor(card);
  return (
    <MnemonicStrip
      mnemonic={strip.mnemonic}
      offer={strip.offer}
      onOpen={() =>
        mnemonics.open(card.item.topicItemId, strip.forgetCount, {
          word: mnemonics.wordOf(card),
          fromQueue: card.mnemonic,
        })
      }
    />
  );
}

type StudyRatingControlsProps = {
  isPending: boolean;
  onRate: (rating: FsrsRating) => void;
  showGuide: boolean;
  onToggleGuide: () => void;
};

function StudyRatingControls({
  isPending,
  onRate,
  showGuide,
  onToggleGuide,
}: StudyRatingControlsProps) {
  const isDark = useColorMode() === 'dark';
  return (
    <>
      <View className="flex-row gap-1.5">
        {RATINGS.map(rating => (
          <Pressable
            key={rating.value}
            onPress={() => onRate(rating.value)}
            disabled={isPending}
            accessibilityRole="button"
            accessibilityLabel={translate(rating.titleKey)}
            accessibilityState={{ disabled: isPending, busy: isPending }}
            className={`h-12 flex-1 items-center justify-center rounded-xl border-2 border-b-4 border-line border-b-edge active:translate-y-px ${rating.background}`}
          >
            {isPending ? (
              <BouncingDots
                color={isDark ? rating.darkColor : rating.color}
                size={6}
                gap={4}
                bounceHeight={5}
              />
            ) : (
              <Text
                style={{ color: isDark ? rating.darkColor : rating.color }}
                className="font-nunito text-xs font-black"
              >
                {translate(rating.titleKey)}
              </Text>
            )}
          </Pressable>
        ))}
      </View>
      <Pressable
        onPress={onToggleGuide}
        accessibilityRole="button"
        accessibilityState={{ expanded: showGuide }}
        className="mt-2 min-h-10 items-center justify-center"
      >
        <Text className="font-inter text-xs font-semibold text-neutral-500 dark:text-neutral-300">
          {translate(showGuide ? 'learn.hub.rating_guide_hide' : 'learn.hub.rating_guide_show')}
        </Text>
      </Pressable>
      {showGuide && (
        <View className="mt-1 gap-1 rounded-xl border border-line bg-surface-raised px-3 py-2">
          {RATINGS.map(rating => (
            <Text
              key={rating.value}
              className="font-inter text-xs/5 text-neutral-600 dark:text-neutral-200"
            >
              <Text style={{ color: rating.color }} className="font-bold">
                {translate(rating.titleKey)}:{' '}
              </Text>
              {translate(`learn.hub.rating_${rating.value.toLowerCase()}_hint` as TxKeyPath)}
            </Text>
          ))}
        </View>
      )}
    </>
  );
}
