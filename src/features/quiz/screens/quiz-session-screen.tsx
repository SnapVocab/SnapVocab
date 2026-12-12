import type { NavigationAction } from '@react-navigation/native';
import { useFocusEffect, useNavigation, usePreventRemove } from '@react-navigation/native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as React from 'react';
import { ActivityIndicator, BackHandler, Keyboard, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FocusAwareStatusBar, Pressable, Text, useSurface } from '@/components/ui';
import { Snapy } from '@/components/ui/snapy';
import { translate } from '@/lib/i18n';
import { useQuiz } from '../api/quiz-api';
import { FillBlankQuizView } from '../components/fill-blank-quiz-view';
import { MatchingQuizView } from '../components/matching-quiz-view';
import { MultipleChoiceQuizView } from '../components/multiple-choice-quiz-view';
import { QuizExitModal } from '../components/quiz-exit-modal';
import { useFinishQuiz } from '../hooks/use-finish-quiz';
import { isQuizFullyResolved, isQuizSessionExpired } from '../utils';

type NoticeAction = { label: string; onPress: () => void; busy?: boolean };

function SessionNotice({
  title,
  message,
  primary,
  onBack,
}: {
  title: string;
  message: string;
  primary: NoticeAction;
  onBack: () => void;
}) {
  const surface = useSurface();
  return (
    <SafeAreaView
      style={{ flex: 1 }}
      className="flex-1 items-center justify-center bg-background p-6"
    >
      <Snapy
        pose="bat_ngo"
        animation="shake"
        style={{ width: 120, height: 120 }}
        className="mb-6"
      />
      <Text className="text-center font-nunito text-[20px] font-extrabold text-mascot-navy dark:text-neutral-50">
        {title}
      </Text>
      <Text className="mt-2 mb-6 px-6 text-center font-inter text-[14px] leading-relaxed text-muted-foreground">
        {message}
      </Text>

      <View className="w-full max-w-xs gap-3">
        <Pressable
          onPress={primary.onPress}
          disabled={primary.busy}
          accessibilityRole="button"
          className="h-12 w-full items-center justify-center rounded-xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
        >
          {primary.busy ? (
            <ActivityIndicator size="small" color={surface.onBrand} />
          ) : (
            <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
              {primary.label}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          className="h-12 w-full items-center justify-center rounded-xl bg-muted active:bg-pressed"
        >
          <Text className="font-nunito text-[15px] font-extrabold text-neutral-700 dark:text-neutral-200">
            {translate('quiz.btn_back')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function QuizSessionScreen() {
  const surface = useSurface();
  const router = useRouter();
  const params = useLocalSearchParams<{
    quizId?: string;
  }>();

  const quizId = params.quizId ? Number(params.quizId) : null;

  // Safe navigation back
  const navigateBackSafely = () => {
    try {
      if (router && typeof router.canGoBack === 'function' && router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(app)/(tabs)/learn' as any);
      }
    } catch {
      router.replace('/(app)/(tabs)/learn' as any);
    }
  };

  const { data: quiz, isError, error, refetch, isFetchedAfterMount } = useQuiz(quizId);
  const expired = isQuizSessionExpired(error);

  // Views seed their position from the Play DTO once, so they must mount on server-fresh state and
  // remount after a resync (server moved on: graded elsewhere, terminal, unresolved units).
  const [epoch, setEpoch] = React.useState(0);
  const resync = React.useCallback(() => {
    void refetch().then(() => setEpoch(e => e + 1));
  }, [refetch]);
  const finishQuiz = useFinishQuiz(quizId ?? 0, resync);

  const navigation = useNavigation();
  const active = quiz?.status === 'IN_PROGRESS' && isFetchedAfterMount && !isError;
  const [showExit, setShowExit] = React.useState(false);
  const pendingBack = React.useRef<NavigationAction | null>(null);
  const leaving = React.useRef(false);
  const requestExit = React.useCallback(() => {
    Keyboard.dismiss();
    setShowExit(true);
  }, []);

  // System Back also works when the session was opened by a deep link at the stack root.
  useFocusEffect(
    React.useCallback(() => {
      if (!active) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (Keyboard.isVisible()) Keyboard.dismiss();
        else requestExit();
        return true;
      });
      return () => sub.remove();
    }, [active, requestExit]),
  );

  usePreventRemove(!!active, ({ data }) => {
    if (leaving.current || !['GO_BACK', 'POP', 'POP_TO_TOP'].includes(data.action.type)) {
      // Completion and expiry replace the route after the server resolves the session.
      navigation.dispatch(data.action);
      return;
    }
    pendingBack.current = data.action;
    requestExit();
  });

  const closeExit = () => {
    pendingBack.current = null;
    setShowExit(false);
  };
  const leaveQuiz = () => {
    leaving.current = true;
    setShowExit(false);
    if (pendingBack.current) navigation.dispatch(pendingBack.current);
    else navigateBackSafely();
  };

  // 1. LOADING STATE — cached Play data may be stale (answers made since), so wait for a fresh fetch.
  if (quizId !== null && !isFetchedAfterMount && !isError) {
    return (
      <SafeAreaView
        style={{ flex: 1 }}
        className="flex-1 items-center justify-center bg-background p-6"
      >
        <Snapy
          pose="tap_trung"
          animation="idle"
          style={{ width: 120, height: 120 }}
          className="mb-6"
        />
        <ActivityIndicator size="large" color={surface.action} className="mb-4" />
        <Text className="text-center font-nunito text-[18px] font-black text-mascot-navy dark:text-white">
          {translate('quiz.loading_title')}
        </Text>
        <Text className="mt-1 text-center font-inter text-[13px] font-medium text-muted-foreground">
          {translate('quiz.loading_desc')}
        </Text>
      </SafeAreaView>
    );
  }

  // 2. ERROR / NOT FOUND STATE — retrying an expired session can never succeed, so offer a new quiz (D17).
  if (isError || !quiz) {
    return (
      <SafeAreaView
        style={{ flex: 1 }}
        className="flex-1 items-center justify-center bg-background p-6"
      >
        <Snapy
          pose="bat_ngo"
          animation="shake"
          style={{ width: 120, height: 120 }}
          className="mb-6"
        />
        <Text className="text-center font-nunito text-[20px] font-black text-mascot-navy dark:text-white">
          {expired ? translate('quiz.error_expired_title') : translate('quiz.error_generic_title')}
        </Text>
        <Text className="mt-2 mb-6 px-6 text-center font-inter text-[14px] leading-relaxed text-muted-foreground">
          {expired ? translate('quiz.error_expired_desc') : translate('quiz.error_generic_desc')}
        </Text>

        <View className="w-full max-w-xs gap-3">
          {/* Retrying an expired session can never succeed, so offer a new quiz instead (D16). */}
          <Pressable
            onPress={() => (expired ? router.replace('/(app)/study/quiz-setup' as any) : refetch())}
            accessibilityRole="button"
            className="h-13 w-full items-center justify-center rounded-2xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
          >
            <Text className="font-nunito text-[15px] font-black tracking-wider text-on-brand uppercase">
              {expired ? translate('quiz.btn_new_quiz') : translate('quiz.retry')}
            </Text>
          </Pressable>

          <Pressable
            onPress={navigateBackSafely}
            accessibilityRole="button"
            className="h-13 w-full items-center justify-center rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface active:translate-y-[2px] active:bg-pressed"
          >
            <Text className="font-nunito text-[15px] font-black tracking-wider text-neutral-700 uppercase dark:text-neutral-200">
              {translate('quiz.btn_back')}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // 3. TERMINAL SESSION — never offer answering on a finished quiz.
  if (quiz.status === 'COMPLETED') {
    return (
      <SessionNotice
        title={translate('quiz.session_completed_title')}
        message={translate('quiz.session_completed_body')}
        primary={{
          label: translate('quiz.see_result'),
          onPress: () =>
            router.replace({
              pathname: '/(app)/study/quiz-result' as any,
              params: { quizId: String(quiz.quizId) },
            }),
        }}
        onBack={navigateBackSafely}
      />
    );
  }
  if (quiz.status !== 'IN_PROGRESS') {
    return (
      <SessionNotice
        title={
          quiz.status === 'CANCELLED'
            ? translate('quiz.cancelled_title')
            : translate('quiz.error_expired_title')
        }
        message={translate('quiz.session_unavailable_body')}
        primary={{
          label: translate('quiz.btn_new_quiz'),
          onPress: () => router.replace('/(app)/study/quiz-setup' as any),
        }}
        onBack={navigateBackSafely}
      />
    );
  }

  const viewProps = { quiz, onExit: requestExit, onResync: resync };
  let view;
  if (isQuizFullyResolved(quiz)) {
    view = (
      <SessionNotice
        title={translate('quiz.all_questions_done')}
        message={translate('quiz.finish_to_save')}
        primary={{
          label: translate('quiz.finish_quiz'),
          onPress: finishQuiz.finish,
          busy: finishQuiz.isPending,
        }}
        onBack={requestExit}
      />
    );
  } else if (quiz.mode === 'MATCHING') {
    view = <MatchingQuizView key={epoch} {...viewProps} />;
  } else if (quiz.mode === 'FILL_BLANK') {
    view = <FillBlankQuizView key={epoch} {...viewProps} />;
  } else {
    view = <MultipleChoiceQuizView key={epoch} {...viewProps} />;
  }

  return (
    <>
      <FocusAwareStatusBar />
      {view}
      <QuizExitModal
        visible={showExit}
        quizId={quiz.quizId}
        onClose={closeExit}
        onExited={leaveQuiz}
      />
    </>
  );
}
