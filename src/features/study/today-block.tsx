import { useRouter } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { Snapy } from '@/components/Snapy';
import { Button, Text } from '@/components/ui';
import { translate } from '@/lib/i18n';
import { useStudyToday } from './api';
import { StudyCountLabels } from './study-count-labels';
import { EXPLORE_HREF } from './today-state';

const actionStyle = 'h-auto min-h-12 py-2.5';
const actionText = 'shrink text-center normal-case tracking-normal';

export function TodayBlock({
  displayName,
  savedCount,
}: {
  displayName: string;
  savedCount?: number;
}) {
  const router = useRouter();
  const today = useStudyToday();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale > 1.2;
  const plan = today.data;
  let title = translate('home.today_session');
  let detail;
  let actions;

  if (today.isError) {
    detail = (
      <Text className="text-sm text-neutral-700 dark:text-neutral-200" tx="learn.today.error" />
    );
    actions = (
      <Button
        variant="white"
        className={actionStyle}
        textClassName={actionText}
        tx="study_limits.retry"
        onPress={() => void today.refetch()}
      />
    );
  } else if (!plan) {
    detail = (
      <Text
        accessibilityState={{ busy: true }}
        className="text-sm text-neutral-600 dark:text-neutral-300"
        tx="home.today_loading"
      />
    );
  } else if (plan.sessionCount > 0) {
    detail = <StudyCountLabels counts={plan} />;
    actions = (
      <Button
        className={actionStyle}
        textClassName={actionText}
        label={translate('home.study_cards', { count: plan.sessionCount })}
        onPress={() => router.push('/(app)/study/session')}
      />
    );
  } else if (plan.totalWords === 0) {
    title = translate('home.no_study_cards');
    actions = (
      <>
        {savedCount === 0 && (
          <Button
            className={actionStyle}
            textClassName={actionText}
            tx="home.capture_first"
            onPress={() => router.navigate('/camera')}
          />
        )}
        {savedCount !== undefined && savedCount > 0 && (
          <Button
            className={actionStyle}
            textClassName={actionText}
            tx="home.choose_saved_word"
            onPress={() => router.push('/my-words')}
          />
        )}
        <Button
          variant={savedCount === undefined ? 'primary' : 'white'}
          className={actionStyle}
          textClassName={actionText}
          tx="learn.today.cta_explore"
          onPress={() => router.push(EXPLORE_HREF)}
        />
      </>
    );
  } else {
    title = translate(plan.studiedToday > 0 ? 'home.finished_cards' : 'home.no_cards_due');
    if (plan.dueTomorrow > 0)
      detail = (
        <Text className="text-sm text-neutral-700 dark:text-neutral-200">
          {translate('learn.today.done_tomorrow', { count: plan.dueTomorrow })}
        </Text>
      );
    actions = (
      <Button
        variant="white"
        className={actionStyle}
        textClassName={actionText}
        tx="home.choose_activity"
        onPress={() => router.navigate('/learn')}
      />
    );
  }

  return (
    <View className="mb-4 rounded-3xl border border-b-4 border-primary-200 border-b-primary-300 bg-primary-50 p-4 dark:border-line dark:border-b-edge dark:bg-surface-raised">
      <View className="flex-row items-center gap-3">
        <View className="min-w-0 flex-1 gap-1">
          <Text className="font-nunito text-xl font-black text-mascot-navy dark:text-white">
            {translate('home.hello_name', { name: displayName })}
          </Text>
          <Text
            accessibilityRole="header"
            className="font-nunito text-lg font-extrabold text-mascot-navy dark:text-white"
          >
            {title}
          </Text>
          {detail}
        </View>
        <Snapy pose="reading" animation="none" className={compact ? 'size-12' : 'size-20'} />
      </View>
      {actions && <View className="mt-3 gap-2">{actions}</View>}
    </View>
  );
}
