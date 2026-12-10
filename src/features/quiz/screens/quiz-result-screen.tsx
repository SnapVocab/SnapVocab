/* eslint-disable max-lines-per-function */
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, Animated, Dimensions, Easing, ScrollView, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, Text, useSurface } from '@/components/ui';
import { CheckCircleIcon, ClockIcon, HomeIcon, XCircleIcon } from '@/components/ui/icons';
import { RewardIcon } from '@/components/ui/rewards/reward-icon';
import { Snapy } from '@/components/ui/snapy';
import { QuizResultBadgeRow } from '@/features/badges';
import { translate } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useQuizResult } from '../api/quiz-api';
import { formatQuizAccuracy, formatQuizDuration } from '../utils';

const { height, width } = Dimensions.get('window');
const CONFETTI_COLORS = ['#58CC02', '#1CB0F6', '#FFC42E', '#FF8A00', '#2B70C9'] as const;

export function QuizResultScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const surface = useSurface();
  const reducedMotion = useReducedMotion();

  const params = useLocalSearchParams<{
    quizId?: string;
  }>();

  const quizId = params.quizId ? Number(params.quizId) : null;
  const { data: result, isLoading, refetch } = useQuizResult(quizId);

  const summary = result?.summary;
  const score = summary?.correctCount ?? 0;
  const total = summary?.totalUnits ?? 0;
  const accuracy = summary ? formatQuizAccuracy(summary.accuracy) : 0;
  const topicName = result?.topicName || translate('quiz.default_topic');
  const direction = result?.direction || 'EN_VI';

  const wrongAnswers = result?.items?.filter(i => i.outcome === 'INCORRECT') || [];
  const isPerfect = wrongAnswers.length === 0 && score > 0;
  const xpEarned = result?.xp?.amount ?? 0;
  const xpBonus = result?.xp?.bonusAmount ?? 0;

  // Animations
  const scaleAnim = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const fadeAnim = useRef(new Animated.Value(reducedMotion ? 1 : 0)).current;
  const confettiAnim = useRef(new Animated.Value(0)).current;

  const confettiPieces = useMemo(() => {
    return Array.from({ length: 18 }, (_, i) => ({
      left: (((i * 67 + 19) % 94) / 100) * width,
      size: 7 + (i % 4) * 2,
      rotate: (i * 47) % 360,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    }));
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      scaleAnim.setValue(1);
      fadeAnim.setValue(1);
      return;
    }
    // Reward Pop-in
    Animated.sequence([
      Animated.delay(200),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();

    // Confetti Fall
    Animated.timing(confettiAnim, {
      toValue: 1,
      duration: 2200,
      easing: Easing.linear,
      useNativeDriver: true,
    }).start();
  }, [confettiAnim, fadeAnim, reducedMotion, scaleAnim]);

  const renderConfetti = () => {
    if (reducedMotion) {
      return null;
    }
    const pieces = confettiPieces.map((piece, i) => {
      const translateY = confettiAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [-50, height + 50],
      });
      const rotateInterpolate = confettiAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [`${piece.rotate}deg`, `${piece.rotate + 360}deg`],
      });

      return (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            left: piece.left,
            top: -50,
            width: piece.size,
            height: piece.size,
            backgroundColor: piece.color,
            borderRadius: 3,
            transform: [{ translateY }, { rotate: rotateInterpolate }],
            opacity: confettiAnim.interpolate({
              inputRange: [0, 0.8, 1],
              outputRange: [1, 1, 0],
            }),
          }}
        />
      );
    });

    return (
      <View pointerEvents="none" className="absolute inset-0 z-50 overflow-hidden">
        {pieces}
      </View>
    );
  };

  const handleGoHome = () => {
    router.replace('/(app)/(tabs)/learn' as any);
  };

  const handleGoHistory = () => {
    router.push('/(app)/study/quiz-history' as any);
  };

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={surface.action} className="mb-4" />
        <Text className="font-nunito text-[16px] font-extrabold text-mascot-navy dark:text-neutral-50">
          {translate('quiz.result_loading')}
        </Text>
      </SafeAreaView>
    );
  }

  // No server result (e.g. QUIZ_NOT_FINISHED): never render a fake 0/0 completion.
  if (!result) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-background px-6">
        <Text className="text-center font-nunito text-[16px] font-extrabold text-mascot-navy dark:text-neutral-50">
          {translate('quiz.result_error')}
        </Text>
        <Pressable
          onPress={() => void refetch()}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.retry')}
          className="min-h-12 justify-center rounded-2xl border-b-4 border-brand-edge bg-brand px-6 active:translate-y-[2px] active:bg-brand-pressed"
        >
          <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
            {translate('quiz.retry')}
          </Text>
        </Pressable>
        <Pressable
          onPress={handleGoHome}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.home')}
          className="min-h-12 justify-center px-6 active:opacity-60"
        >
          <Text className="font-nunito text-[15px] font-extrabold text-mascot-navy dark:text-neutral-50">
            {translate('quiz.home')}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  // Only a COMPLETED quiz has a final score (summary is null otherwise): never show a cancelled or
  // expired session as a 0/0 completion.
  if (result.status !== 'COMPLETED' || !summary) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center gap-4 bg-background px-6">
        <Snapy pose="suy_nghi" animation="idle" style={{ width: 110, height: 110 }} />
        <Text className="text-center font-nunito text-[20px] font-extrabold text-mascot-navy dark:text-neutral-50">
          {result.status === 'CANCELLED'
            ? translate('quiz.cancelled_title')
            : translate('quiz.error_expired_title')}
        </Text>
        <Text className="text-center font-inter text-[14px] leading-relaxed text-muted-foreground">
          {topicName}
          {' · '}
          {translate('quiz.not_graded')}
        </Text>
        <Pressable
          onPress={handleGoHistory}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.history_title')}
          className="min-h-12 justify-center rounded-2xl border-b-4 border-brand-edge bg-brand px-6 active:translate-y-[2px] active:bg-brand-pressed"
        >
          <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
            {translate('quiz.history_title')}
          </Text>
        </Pressable>
        <Pressable
          onPress={handleGoHome}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.home')}
          className="min-h-12 justify-center px-6 active:opacity-60"
        >
          <Text className="font-nunito text-[15px] font-extrabold text-mascot-navy dark:text-neutral-50">
            {translate('quiz.home')}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* 1. CONFETTI (Background overlay) */}
      {renderConfetti()}

      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 96 }}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. CELEBRATION HEADER */}
        <View className="items-center pt-5 pb-3">
          <Snapy
            pose={isPerfect ? 'tu_hao' : accuracy >= 80 ? 'an_mung' : 'suy_nghi'}
            animation={reducedMotion ? 'none' : isPerfect ? 'celebrate' : 'bounce'}
            style={{ width: 120, height: 120 }}
            className="mb-2"
          />
          <Text className="px-4 text-center font-nunito text-[26px] leading-tight font-extrabold text-mascot-navy dark:text-neutral-50">
            {isPerfect
              ? translate('quiz.perfect')
              : accuracy >= 70
                ? translate('quiz.completed_well')
                : translate('quiz.completed')}
          </Text>
          <Text className="mt-1 px-4 text-center font-inter text-[14px] font-medium text-muted-foreground">
            {isPerfect ? translate('quiz.perfect_body') : translate('quiz.completed_body')}
          </Text>
        </View>

        {/* 3. SCORE HERO */}
        <View className="mb-5 items-center">
          <View className="mb-3 flex-row items-center gap-2">
            <View className="rounded-full border border-line bg-surface px-3 py-1">
              <Text className="font-nunito text-[12px] font-bold text-mascot-navy dark:text-neutral-50">
                {topicName}
              </Text>
            </View>
            <View className="rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 dark:border-primary-500/40 dark:bg-primary-500/15">
              <Text className="font-inter text-[11px] font-bold text-primary-700 dark:text-primary-300">
                {/* Listening and fill-blank have no EN/VI direction: the chip names the mode instead. */}
                {result?.mode === 'LISTENING'
                  ? translate('quiz.listening')
                  : result?.mode === 'FILL_BLANK'
                    ? translate('quiz.fill_blank')
                    : direction === 'VI_EN'
                      ? translate('quiz.direction_vi_en')
                      : translate('quiz.direction_en_vi')}
              </Text>
            </View>
          </View>

          <Text className="font-nunito text-[40px] leading-tight font-black text-mascot-navy tabular-nums dark:text-neutral-50">
            {`${score} / ${total}`}
          </Text>
          <Text className="font-inter text-[14px] font-bold text-muted-foreground tabular-nums">
            {`${translate('quiz.accuracy_label')} ${accuracy}%`}
          </Text>
        </View>

        {/* 4. UNIFIED SUMMARY & REWARD CARD */}
        <Animated.View
          style={{ transform: [{ scale: scaleAnim }], opacity: scaleAnim }}
          className="mx-5 mb-6 rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface p-4"
        >
          {/* Compact 3-column metrics */}
          <View className="flex-row items-center pb-4">
            <View className="flex-1 items-center border-r border-line pr-2">
              <Text className="font-nunito text-[22px] font-black text-success-600 tabular-nums dark:text-success-300">
                {score}
              </Text>
              <Text className="font-inter text-[12px] font-semibold text-muted-foreground">
                {translate('quiz.correct')}
              </Text>
            </View>
            <View className="flex-1 items-center border-r border-line px-2">
              <Text className="font-nunito text-[22px] font-black text-error-600 tabular-nums dark:text-error-300">
                {total - score}
              </Text>
              <Text className="font-inter text-[12px] font-semibold text-muted-foreground">
                {translate('quiz.incorrect')}
              </Text>
            </View>
            <View className="flex-1 items-center pl-2">
              <Text className="font-nunito text-[20px] font-black text-mascot-navy tabular-nums dark:text-neutral-50">
                {formatQuizDuration(result?.durationSeconds)}
              </Text>
              <Text className="font-inter text-[12px] font-semibold text-muted-foreground">
                {translate('quiz.duration')}
              </Text>
            </View>
          </View>

          {/* XP reward row */}
          <View className="flex-row items-center justify-between border-t border-line pt-3.5">
            <View className="flex-row items-center gap-3">
              <View className="size-11 items-center justify-center rounded-xl border border-line bg-surface-raised">
                <RewardIcon type="xp" size={30} />
              </View>
              <View>
                <Text className="font-inter text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                  {translate('quiz.rewards_heading')}
                </Text>
                <Text
                  className={cn(
                    'font-nunito text-[17px] font-black tabular-nums',
                    xpEarned > 0 ? 'text-action' : 'text-muted-foreground',
                  )}
                >
                  {`+${xpEarned} XP`}
                </Text>
              </View>
            </View>
            {xpBonus > 0 && (
              <View className="rounded-lg border border-reward-border bg-reward-surface px-2.5 py-1">
                <Text className="font-inter text-[11px] font-bold text-on-reward-surface tabular-nums">
                  {translate('quiz.xp_booster_bonus', { amount: xpBonus })}
                </Text>
              </View>
            )}
          </View>

          <View className="mt-3.5 w-full flex-row items-center gap-2.5 rounded-xl border border-reward-border bg-reward-surface px-3.5 py-2.5">
            <RewardIcon type="coin" size={18} />
            <Text className="flex-1 font-inter text-[12.5px] font-semibold text-on-reward-surface">
              {translate('quiz.coins_from_missions')}
            </Text>
          </View>
          <QuizResultBadgeRow />
        </Animated.View>

        <Animated.View style={{ opacity: fadeAnim }}>
          {/* 5. WRONG ANSWERS SECTION */}
          {wrongAnswers.length > 0 ? (
            <View className="mb-6 px-5">
              <Text className="mb-1 font-nunito text-[18px] font-extrabold text-mascot-navy dark:text-neutral-50">
                {translate('quiz.review_section')}
              </Text>
              <Text className="mb-3 font-inter text-[13px] font-semibold text-muted-foreground">
                {translate('quiz.review_count_prefix')} {wrongAnswers.length}{' '}
                {translate('quiz.review_count_suffix')}
              </Text>

              <View className="gap-3">
                {wrongAnswers.map((wrong, idx) => (
                  <View
                    key={wrong.questionId || `w_${idx}`}
                    className="rounded-2xl border-2 border-b-4 border-error-200 border-b-error-300 bg-surface p-4 dark:border-error-500/40 dark:border-b-error-500/50"
                  >
                    <Text
                      className={cn(
                        'font-nunito text-[17px] font-extrabold text-mascot-navy dark:text-neutral-50',
                        wrong.meaning ? 'mb-0.5' : 'mb-2.5',
                      )}
                    >
                      {wrong.prompt}
                    </Text>
                    {/* Listening: the heard word and the answer are the same, so its meaning says what it was. */}
                    {!!wrong.meaning && (
                      <Text className="mb-2.5 font-inter text-[13px] font-medium text-muted-foreground">
                        {wrong.meaning}
                      </Text>
                    )}
                    <View className="gap-2">
                      <View className="flex-row items-start gap-2.5">
                        <View className="mt-0.5 size-5 items-center justify-center rounded-full border border-success-200 bg-success-100 dark:border-success-500/40 dark:bg-success-500/15">
                          <CheckCircleIcon
                            size={14}
                            color={surface.isDark ? '#86EFAC' : '#16A34A'}
                          />
                        </View>
                        <Text className="flex-1 font-inter text-[14px] font-medium text-neutral-600 dark:text-neutral-300">
                          {translate('quiz.correct_answer')}{' '}
                          <Text className="font-bold text-success-700 dark:text-success-300">
                            {wrong.correctAnswer}
                          </Text>
                        </Text>
                      </View>
                      {wrong.learnerAnswer && (
                        <View className="flex-row items-start gap-2.5">
                          <View className="mt-0.5 size-5 items-center justify-center rounded-full border border-error-200 bg-error-100 dark:border-error-500/40 dark:bg-error-500/15">
                            <XCircleIcon size={14} color={surface.isDark ? '#FCA5A5' : '#DC2626'} />
                          </View>
                          <Text className="flex-1 font-inter text-[14px] font-medium text-neutral-600 dark:text-neutral-300">
                            {translate('quiz.your_answer')}{' '}
                            <Text className="font-bold text-error-700 dark:text-error-300">
                              {wrong.learnerAnswer}
                            </Text>
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View className="mx-5 mb-6 items-center rounded-2xl border-2 border-b-4 border-success-200 border-b-success-300 bg-success-50/90 p-5 dark:border-success-500/40 dark:border-b-success-500/50 dark:bg-success-500/15">
              <View className="mb-2.5 size-11 items-center justify-center rounded-2xl border-b-2 border-brand-edge bg-brand">
                <CheckCircleIcon size={22} color={surface.onBrand} />
              </View>
              <Text className="text-center font-nunito text-[18px] font-extrabold text-success-800 dark:text-success-300">
                {translate('quiz.perfect_accuracy')}
              </Text>
              <Text className="mt-1 text-center font-inter text-[13px] font-medium text-success-700 dark:text-success-300">
                {translate('quiz.all_correct_body')}
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* 6. BOTTOM ACTIONS */}
      <View
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        className="absolute inset-x-0 bottom-0 flex-row gap-3 border-t border-line bg-surface px-4 pt-3"
      >
        <Pressable
          onPress={handleGoHome}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.home')}
          className="h-13 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface-raised active:translate-y-[2px] active:bg-pressed"
        >
          <HomeIcon size={20} color={surface.text} />
          <Text className="font-nunito text-[15px] font-extrabold text-mascot-navy uppercase dark:text-neutral-100">
            {translate('quiz.home')}
          </Text>
        </Pressable>

        <Pressable
          onPress={handleGoHistory}
          accessibilityRole="button"
          accessibilityLabel={translate('quiz.history_title')}
          className="h-13 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
        >
          <ClockIcon size={20} color={surface.onBrand} />
          <Text className="font-nunito text-[15px] font-extrabold text-on-brand uppercase">
            {translate('quiz.history_title')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
