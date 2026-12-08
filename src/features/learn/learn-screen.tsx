import type { Href } from 'expo-router';
import type { TxKeyPath } from '@/lib/i18n';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar, Pressable, Text, useSurface, View } from '@/components/ui';
import { ArrowRightIcon, ChevronRightIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';

type Activity = {
  title: TxKeyPath;
  description: TxKeyPath;
  action: TxKeyPath;
  route: Href;
  image: number;
  cardStyle: string;
  actionStyle: string;
  ink: string;
};

const collections: Activity = {
  title: 'home.collections',
  description: 'learn.collections_intro',
  action: 'learn.open_collections',
  route: '/collections',
  image: require('../../assets/images/snapy-reading.png'),
  cardStyle: 'border-primary-200 bg-primary-50 dark:border-primary-900 dark:bg-primary-900/30',
  actionStyle: 'border-brand-edge bg-brand',
  ink: '#1B2416',
};

const practice: Activity[] = [
  {
    title: 'home.quiz',
    description: 'learn.quiz_subtitle',
    action: 'learn.play_quiz',
    route: '/study/quiz-setup',
    image: require('../../assets/images/mascot/actions/snapy-nhay-len-trimmed.png'),
    cardStyle: 'border-purple-100 bg-purple-50 dark:border-purple-700/60 dark:bg-purple-700/15',
    actionStyle: 'border-purple-700 bg-purple-600',
    ink: '#FFFFFF',
  },
  {
    title: 'story.lab_title',
    description: 'learn.story_intro',
    action: 'learn.open_story',
    route: '/story',
    image: require('../../assets/images/mascot/actions/snapy-doc-sach-trimmed.png'),
    cardStyle: 'border-reward-100 bg-reward-50 dark:border-reward-700/50 dark:bg-reward-700/15',
    actionStyle: 'border-reward-700 bg-reward-500',
    ink: '#352300',
  },
  {
    title: 'pronunciation.hub_title',
    description: 'learn.pronunciation_intro',
    action: 'learn.choose_lesson',
    route: '/pronunciation',
    image: require('../../assets/images/snapy-speaking.webp'),
    cardStyle: 'border-info-100 bg-info-50 dark:border-info-800 dark:bg-info-900/30',
    actionStyle: 'border-info-900 bg-info-700',
    ink: '#FFFFFF',
  },
];

function ActivityCard({ activity, artSize }: { activity: Activity; artSize: number }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={translate(activity.title)}
      accessibilityHint={translate(activity.description)}
      onPress={() => router.push(activity.route)}
      className={`min-h-36 flex-row items-center gap-2 overflow-hidden rounded-2xl border px-4 py-4 active:opacity-85 ${activity.cardStyle}`}
    >
      <View className="min-w-0 flex-1 items-start">
        <Text className="font-nunito text-xl font-black text-mascot-navy dark:text-white">{translate(activity.title)}</Text>
        <Text className="mt-1 font-inter text-sm/5 text-neutral-600 dark:text-neutral-200">{translate(activity.description)}</Text>
        <View className={`mt-3 min-h-11 max-w-full flex-row items-center gap-2 rounded-xl border-b-4 px-3.5 py-2 ${activity.actionStyle}`}>
          <Text style={{ color: activity.ink }} className="shrink font-nunito text-sm font-extrabold">{translate(activity.action)}</Text>
          <ArrowRightIcon size={16} color={activity.ink} />
        </View>
      </View>
      <ExpoImage accessible={false} source={activity.image} style={{ width: artSize, height: artSize }} contentFit="contain" cachePolicy="memory-disk" />
    </Pressable>
  );
}

export function LearnScreen() {
  const surface = useSurface();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const artSize = width / fontScale < 320 ? 64 : 100;

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: surface.background }}>
      <FocusAwareStatusBar />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}>
        <View className="w-full max-w-2xl self-center">
          <Text accessibilityRole="header" className="font-nunito text-2xl font-black text-mascot-navy dark:text-white">
            {translate('learn.tab_label')}
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/')}
            className="mb-2 min-h-12 max-w-full flex-row items-center gap-1 self-start rounded-lg active:opacity-75"
          >
            <Text className="shrink font-nunito text-base font-extrabold text-action">{translate('learn.session_on_home')}</Text>
            <ChevronRightIcon size={17} color={surface.action} />
          </Pressable>
          <ActivityCard activity={collections} artSize={artSize} />
          <Text accessibilityRole="header" className="mb-3 mt-5 font-nunito text-xl font-black text-mascot-navy dark:text-white">
            {translate('learn.practice_heading')}
          </Text>
          <View className="gap-3">
            {practice.map(activity => <ActivityCard key={activity.title} activity={activity} artSize={artSize} />)}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default LearnScreen;
