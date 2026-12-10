import * as React from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import { Pressable, Text, useSurface } from '@/components/ui';
import { LogOutIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';
import { useCancelQuiz } from '../api/quiz-api';
import { useExpiredSessionHandler } from '../hooks/use-expired-session-handler';

export type QuizExitModalProps = {
  visible: boolean;
  quizId: number;
  onClose: () => void;
  onExited: () => void;
};

/**
 * "Thoát" cancels the session and leaves only after the server confirmed it, so the learner is
 * never told a quiz was cancelled while it is still IN_PROGRESS. Cancel is replay-safe server-side.
 */
export function QuizExitModal({ visible, quizId, onClose, onExited }: QuizExitModalProps) {
  const surface = useSurface();
  const cancelMutation = useCancelQuiz();
  const handleExpiredSession = useExpiredSessionHandler();
  const [failed, setFailed] = React.useState(false);

  const handleExit = () => {
    if (cancelMutation.isPending) return;
    setFailed(false);
    cancelMutation.mutate(
      { quizId },
      {
        onSuccess: () => {
          onExited();
        },
        onError: error => {
          if (handleExpiredSession(error)) {
            onClose();
            return;
          }
          setFailed(true);
        },
      },
    );
  };

  const handleStay = () => {
    if (cancelMutation.isPending) return;
    setFailed(false);
    onClose();
  };

  if (!visible) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleStay}>
      <View className="flex-1 items-center justify-center bg-black/50 p-6">
        <View className="w-full max-w-sm rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-6">
          <View className="mb-4 size-14 items-center justify-center self-center rounded-2xl bg-amber-50 dark:bg-amber-500/15">
            <LogOutIcon size={28} color={surface.isDark ? '#FCD34D' : '#D97706'} />
          </View>

          <Text className="mb-2 text-center font-nunito text-[20px] font-extrabold text-mascot-navy dark:text-neutral-50">
            {translate('quiz.exit_title')}
          </Text>
          <Text className="mb-6 text-center font-inter text-[14px] leading-relaxed text-muted-foreground">
            {translate('quiz.exit_body')}
          </Text>

          {failed && (
            <Text
              accessibilityLiveRegion="polite"
              className="mb-4 text-center font-inter text-[13px] font-semibold text-error-700 dark:text-error-300"
            >
              {translate('quiz.cancel_error')}
            </Text>
          )}

          <View className="gap-2.5">
            <Pressable
              onPress={onExited}
              disabled={cancelMutation.isPending}
              accessibilityRole="button"
              accessibilityLabel={translate('quiz.save_exit')}
              className="min-h-12 w-full items-center justify-center rounded-xl border-b-4 border-brand-edge bg-brand active:translate-y-[2px] active:bg-brand-pressed"
            >
              <Text className="font-nunito text-[15px] font-extrabold text-on-brand">
                {translate('quiz.save_exit')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleExit}
              disabled={cancelMutation.isPending}
              accessibilityRole="button"
              accessibilityLabel={
                failed ? translate('quiz.retry_cancel') : translate('quiz.cancel_quiz')
              }
              accessibilityState={{ busy: cancelMutation.isPending }}
              className="min-h-12 w-full items-center justify-center rounded-xl bg-muted active:bg-pressed"
            >
              {cancelMutation.isPending ? (
                <ActivityIndicator size="small" color={surface.textMuted} />
              ) : (
                <Text className="font-nunito text-[15px] font-extrabold text-error-800 dark:text-error-300">
                  {failed ? translate('quiz.retry_cancel') : translate('quiz.cancel_quiz')}
                </Text>
              )}
            </Pressable>
            <Pressable
              onPress={handleStay}
              disabled={cancelMutation.isPending}
              accessibilityRole="button"
              className="min-h-12 items-center justify-center"
            >
              <Text className="font-nunito text-[15px] font-bold text-foreground">
                {translate('quiz.keep_playing')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
