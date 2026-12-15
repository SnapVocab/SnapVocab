/* eslint-disable max-lines-per-function */
import type { QuizPlayDTO } from '../types';
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, Text, useSurface } from '@/components/ui';
import { useTts } from '@/lib/hooks/use-tts';
import { translate } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useAttemptMatchingPair } from '../api/quiz-api';
import { useExpiredSessionHandler } from '../hooks/use-expired-session-handler';
import { useFinishQuiz } from '../hooks/use-finish-quiz';
import { classifyQuizError } from '../utils';
import { generateIdempotencyKey } from '../utils/idempotency';
import { QuizProgressHeader } from './quiz-progress-header';

// Web Audio Chimes
function playSuccessChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now);
    osc1.frequency.setValueAtTime(659.25, now + 0.08);
    gain1.gain.setValueAtTime(0.2, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);
  } catch {
    // Ignore audio context issues
  }
}

function playErrorBuzz() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.2);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  } catch {
    // Ignore
  }
}

export type MatchingQuizViewProps = {
  quiz: QuizPlayDTO;
  onExit: () => void;
  /** Reload the session from the server when it moved on (pair matched elsewhere, terminal). */
  onResync: () => void;
};

const SCORING_RULE = 'quiz.matching_scoring_rule';

type MatchingTileProps = {
  label: string;
  selected: boolean;
  matched: boolean;
  failed: boolean;
  locked: boolean;
  pairNumber?: number;
  onPress: () => void;
};

function MatchingTile({
  label,
  selected,
  matched,
  failed,
  locked,
  pairNumber,
  onPress,
}: MatchingTileProps) {
  const state = matched ? 'matched' : failed ? 'failed' : selected ? 'selected' : 'idle';
  const colors = tileColors[state];

  return (
    <Pressable
      onPress={onPress}
      disabled={matched || locked}
      accessibilityRole="button"
      accessibilityLabel={
        matched
          ? [translate('quiz.matched_pair', { number: pairNumber ?? '' }), label].join(', ')
          : label
      }
      accessibilityState={{ selected, disabled: matched || locked }}
      className={cn('overflow-hidden rounded-2xl pb-[3px] active:translate-y-px', colors.edge)}
    >
      <View className={cn('min-h-[55px] justify-center rounded-2xl border-2 p-3', colors.face)}>
        <Text className={cn('text-center font-nunito text-[15px] font-extrabold', colors.text)}>
          {matched && `✓ ${pairNumber ?? ''} · `}
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const tileColors = {
  idle: {
    edge: 'bg-edge',
    face: 'border-line bg-surface',
    text: 'text-mascot-navy dark:text-neutral-50',
  },
  selected: {
    edge: 'bg-info-700 dark:bg-info-600',
    face: 'border-info-500 bg-info-50 dark:border-info-400 dark:bg-info-900',
    text: 'text-info-700 dark:text-info-200',
  },
  failed: {
    edge: 'bg-error-700',
    face: 'border-error-500 bg-error-50 dark:bg-error-900',
    text: 'text-error-700 dark:text-error-200',
  },
  matched: {
    edge: 'bg-success-800 dark:bg-success-600',
    face: 'border-success-700 bg-success-50 dark:border-success-300 dark:bg-success-900',
    text: 'text-success-800 dark:text-success-200',
  },
};

export function MatchingQuizView({ quiz, onExit, onResync }: MatchingQuizViewProps) {
  const surface = useSurface();
  const matchingRounds = quiz.matchingRounds || [];
  const { speak } = useTts();

  // Resume at the first round the server has not completed (D18); the Session screen handles "all done".
  const [currentRoundIndex, setCurrentRoundIndex] = useState(() =>
    Math.max(
      0,
      matchingRounds.findIndex(r => !r.completed),
    ),
  );
  const activeRound = matchingRounds[currentRoundIndex] || matchingRounds[0];

  // Selection state
  const [selectedLeftKey, setSelectedLeftKey] = useState<string | null>(null);
  const [selectedRightKey, setSelectedRightKey] = useState<string | null>(null);

  // Matched tiles sets
  const [matchedLeftKeys, setMatchedLeftKeys] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    activeRound?.leftTiles?.forEach(t => {
      if (t.resolved) initial.add(t.key);
    });
    return initial;
  });

  const [matchedRightKeys, setMatchedRightKeys] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    activeRound?.rightTiles?.forEach(t => {
      if (t.matched) initial.add(t.key);
    });
    return initial;
  });

  const [matchedPairNumbers, setMatchedPairNumbers] = useState<Record<string, number>>({});
  const [failedKeys, setFailedKeys] = useState<Set<string>>(new Set());

  // Idempotency key for current pending attempt
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => generateIdempotencyKey());
  // A pair whose attempt may have been committed: tiles stay locked until the SAME pair with the
  // SAME key is confirmed, so a replayed response always describes the pair on screen.
  const [unconfirmedPair, setUnconfirmedPair] = useState<{ left: string; right: string } | null>(
    null,
  );
  const [allRoundsDone, setAllRoundsDone] = useState(false);

  // Feedback beside the grid
  const [bubbleText, setBubbleText] = useState<string>(translate(SCORING_RULE));

  // React Query mutations
  const attemptMutation = useAttemptMatchingPair();
  const finishQuiz = useFinishQuiz(quiz.quizId, onResync);
  const handleExpiredSession = useExpiredSessionHandler();

  // Reset tiles when round changes
  useEffect(() => {
    setSelectedLeftKey(null);
    setSelectedRightKey(null);
    setFailedKeys(new Set());

    const newLeft = new Set<string>();
    activeRound?.leftTiles?.forEach(t => {
      if (t.resolved) newLeft.add(t.key);
    });
    setMatchedLeftKeys(newLeft);

    const newRight = new Set<string>();
    activeRound?.rightTiles?.forEach(t => {
      if (t.matched) newRight.add(t.key);
    });
    setMatchedRightKeys(newRight);
    const numbers: Record<string, number> = {};
    activeRound?.leftTiles.forEach((tile, index) => {
      if (tile.resolved && tile.matchedRightKey) {
        numbers[tile.key] = index + 1;
        numbers[tile.matchedRightKey] = index + 1;
      }
    });
    setMatchedPairNumbers(numbers);

    setBubbleText(translate(SCORING_RULE));
  }, [activeRound]);

  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(feedbackTimer.current), []);

  // Execute pair attempt with server
  const submitPairAttempt = (leftKey: string, rightKey: string) => {
    if (attemptMutation.isPending || !activeRound) return;

    attemptMutation.mutate(
      {
        quizId: quiz.quizId,
        roundNo: activeRound.roundNo,
        data: { leftTileKey: leftKey, rightTileKey: rightKey },
        idempotencyKey,
      },
      {
        onSuccess: data => {
          setUnconfirmedPair(null);
          // Reconcile from the response: on a replay it describes the pair the server recorded.
          if (data.correct) {
            playSuccessChime();
            const pairNumber =
              activeRound.leftTiles.findIndex(tile => tile.key === data.leftTileKey) + 1;
            setMatchedPairNumbers(prev => ({
              ...prev,
              [data.leftTileKey]: pairNumber,
              [data.rightTileKey]: pairNumber,
            }));
            setMatchedLeftKeys(prev => new Set(prev).add(data.leftTileKey));
            setMatchedRightKeys(prev => new Set(prev).add(data.rightTileKey));

            setSelectedLeftKey(null);
            setSelectedRightKey(null);
            setIdempotencyKey(generateIdempotencyKey()); // Fresh key for next pair

            // `correct` = this pair is right; `outcome` = what the pair scores (first attempt only).
            setBubbleText(
              data.outcome === 'CORRECT'
                ? translate('quiz.match_first_try_correct')
                : translate('quiz.match_correct_no_score'),
            );

            if (data.round.completed) {
              if (currentRoundIndex + 1 < matchingRounds.length) {
                feedbackTimer.current = setTimeout(() => {
                  setCurrentRoundIndex(r => r + 1);
                }, 700);
              } else {
                setAllRoundsDone(true);
                feedbackTimer.current = setTimeout(() => {
                  finishQuiz.finish();
                }, 700);
              }
            }
          } else {
            playErrorBuzz();
            setFailedKeys(new Set([data.leftTileKey, data.rightTileKey]));
            setBubbleText(
              data.attemptNo === 1
                ? translate('quiz.match_first_try_wrong')
                : translate('quiz.match_try_again'),
            );

            feedbackTimer.current = setTimeout(() => {
              setSelectedLeftKey(null);
              setSelectedRightKey(null);
              setFailedKeys(new Set());
              setIdempotencyKey(generateIdempotencyKey()); // Fresh key for next attempt
            }, 600);
          }
        },
        onError: error => {
          if (handleExpiredSession(error)) return;
          const kind = classifyQuizError(error);
          if (kind === 'RESYNC') {
            onResync();
          } else if (kind === 'REJECTED') {
            setSelectedLeftKey(null);
            setSelectedRightKey(null);
            setIdempotencyKey(generateIdempotencyKey());
            setBubbleText(translate('quiz.match_send_error'));
          } else {
            setUnconfirmedPair({ left: leftKey, right: rightKey });
          }
        },
      },
    );
  };

  const tilesLocked =
    attemptMutation.isPending || failedKeys.size > 0 || unconfirmedPair !== null || allRoundsDone;

  // Handle tile tap: Left
  const handleLeftTap = (tileKey: string, label: string) => {
    if (matchedLeftKeys.has(tileKey) || tilesLocked) return;

    if (quiz.direction === 'EN_VI') {
      speak(label);
    }

    if (selectedLeftKey === tileKey) {
      setSelectedLeftKey(null);
      return;
    }

    setSelectedLeftKey(tileKey);

    if (selectedRightKey) {
      submitPairAttempt(tileKey, selectedRightKey);
    }
  };

  // Handle tile tap: Right
  const handleRightTap = (tileKey: string, label: string) => {
    if (matchedRightKeys.has(tileKey) || tilesLocked) return;

    if (quiz.direction === 'VI_EN') {
      speak(label);
    }

    if (selectedRightKey === tileKey) {
      setSelectedRightKey(null);
      return;
    }

    setSelectedRightKey(tileKey);

    if (selectedLeftKey) {
      submitPairAttempt(selectedLeftKey, tileKey);
    }
  };

  // Overall progress across rounds
  const totalPairsOverall = matchingRounds.reduce((acc, r) => acc + r.totalPairs, 0);
  const matchedOverall = matchingRounds
    .slice(0, currentRoundIndex)
    .reduce((sum, round) => sum + round.totalPairs, matchedLeftKeys.size);

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background" edges={['top', 'bottom']}>
      <QuizProgressHeader
        current={matchedOverall}
        total={totalPairsOverall}
        label={translate('quiz.pairs')}
        onExit={onExit}
      />

      {/* 2. BODY CONTENT */}
      <ScrollView
        style={{ flex: 1 }}
        className="flex-1"
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 10,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-1">
          <Text
            accessibilityLiveRegion="polite"
            className="mb-3 font-inter text-[14px] text-foreground"
          >
            {bubbleText}
          </Text>

          {/* DUAL COLUMN MATCHING GRID */}
          <View className="flex-1 flex-row gap-3">
            {/* LEFT COLUMN */}
            <View className="flex-1 gap-2.5">
              <Text className="mb-1 text-center font-inter text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
                {quiz.direction === 'VI_EN'
                  ? translate('quiz.vietnamese')
                  : translate('quiz.english')}
              </Text>
              {activeRound?.leftTiles?.map(tile => (
                <MatchingTile
                  key={tile.key}
                  label={tile.label}
                  selected={selectedLeftKey === tile.key}
                  matched={matchedLeftKeys.has(tile.key)}
                  failed={failedKeys.has(tile.key)}
                  locked={tilesLocked}
                  pairNumber={matchedPairNumbers[tile.key]}
                  onPress={() => handleLeftTap(tile.key, tile.label)}
                />
              ))}
            </View>

            {/* RIGHT COLUMN */}
            <View className="flex-1 gap-2.5">
              <Text className="mb-1 text-center font-inter text-[12px] font-bold tracking-wider text-muted-foreground uppercase">
                {quiz.direction === 'VI_EN'
                  ? translate('quiz.english')
                  : translate('quiz.vietnamese')}
              </Text>
              {activeRound?.rightTiles?.map(tile => (
                <MatchingTile
                  key={tile.key}
                  label={tile.label}
                  selected={selectedRightKey === tile.key}
                  matched={matchedRightKeys.has(tile.key)}
                  failed={failedKeys.has(tile.key)}
                  locked={tilesLocked}
                  pairNumber={matchedPairNumbers[tile.key]}
                  onPress={() => handleRightTap(tile.key, tile.label)}
                />
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* 3. ATTEMPT SPINNER FOOTER (IF NETWORK PENDING) */}
      {attemptMutation.isPending && (
        <View className="flex-row items-center justify-center gap-2 border-t border-line bg-surface py-3">
          <ActivityIndicator size="small" color={surface.action} />
          <Text className="font-nunito text-[14px] font-extrabold text-action">
            {translate('quiz.grading_pair')}
          </Text>
        </View>
      )}

      {/* 4. UNCONFIRMED PAIR: resend exactly the same attempt */}
      {unconfirmedPair && !attemptMutation.isPending && (
        <View className="gap-2 border-t border-line bg-surface p-4">
          <Text
            accessibilityLiveRegion="polite"
            className="text-center font-inter text-[13px] font-semibold text-neutral-600 dark:text-neutral-300"
          >
            {translate('quiz.match_unconfirmed')}
          </Text>
          <Pressable
            onPress={() => submitPairAttempt(unconfirmedPair.left, unconfirmedPair.right)}
            accessibilityRole="button"
            className="h-12 w-full items-center justify-center rounded-xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
          >
            <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
              {translate('quiz.resend')}
            </Text>
          </Pressable>
        </View>
      )}

      {/* 5. ALL ROUNDS MATCHED: completion stays reachable if the first complete call failed */}
      {allRoundsDone && (
        <View className="border-t border-line bg-surface p-4">
          <Pressable
            onPress={finishQuiz.finish}
            disabled={finishQuiz.isPending}
            accessibilityRole="button"
            accessibilityState={{ busy: finishQuiz.isPending }}
            className="h-12 w-full items-center justify-center rounded-xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
          >
            {finishQuiz.isPending ? (
              <ActivityIndicator size="small" color={surface.onBrand} />
            ) : (
              <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
                {translate('quiz.finish_quiz')}
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
