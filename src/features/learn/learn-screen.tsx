import type { Href } from 'expo-router';
import { Image as ExpoImage } from 'expo-image';
import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FocusAwareStatusBar, Pressable, Text, useSurface, View } from '@/components/ui';
import { BookIcon, ChevronRightIcon, MicIcon, ZapIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';

export function LearnScreen() {
  const surface = useSurface();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const practiceActivities = [
    {
      id: 'quiz',
      title: translate('home.quiz'),
      description: translate('learn.quiz_subtitle'),
      route: '/study/quiz-setup',
      iconBg: 'bg-purple-500/12 dark:bg-purple-400/15',
      icon: <ZapIcon width={20} height={20} color={surface.isDark ? '#C4B5FD' : '#7C3AED'} />,
    },
    {
      id: 'story',
      title: translate('story.lab_title'),
      description: translate('story.lab_subtitle'),
      route: '/story',
      iconBg: 'bg-amber-500/12 dark:bg-amber-400/15',
      icon: <BookIcon width={20} height={20} color={surface.isDark ? '#FCD34D' : '#D97706'} />,
    },
    {
      id: 'pronunciation',
      title: translate('pronunciation.hub_title'),
      description: translate('pronunciation.hub_subtitle'),
      route: '/pronunciation',
      iconBg: 'bg-sky-500/12 dark:bg-sky-400/15',
      icon: <MicIcon width={20} height={20} color={surface.isDark ? '#7DD3FC' : '#0284C7'} />,
    },
  ] as const;

  return (
    <View style={{ flex: 1, backgroundColor: surface.background }}>
      <FocusAwareStatusBar />
      <View
        style={{ paddingTop: insets.top + 14, backgroundColor: surface.headerBg, borderColor: surface.border }}
        className="border-b px-5 pb-3.5"
      >
        <Text className="font-nunito text-2xl font-black text-mascot-navy dark:text-white">
          {translate('learn.tab_label')}
        </Text>
        <Text className="mt-0.5 font-inter text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
          {translate('learn.choose_activity')}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 32, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Featured Primary Hub: Collections */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translate('home.collections')}
          accessibilityHint={translate('learn.collections.subtitle')}
          onPress={() => router.push('/collections' as Href)}
          className="flex-row items-center gap-3 overflow-hidden rounded-3xl border-2 border-b-4 border-line border-b-edge bg-surface p-5 active:bg-pressed"
        >
          <View className="flex-1">
            <Text className="font-nunito text-xl font-black text-mascot-navy dark:text-white">
              {translate('home.collections')}
            </Text>
            <Text className="mt-1 font-inter text-xs/5 text-neutral-500 dark:text-neutral-400" numberOfLines={2}>
              {translate('learn.collections.subtitle')}
            </Text>
            <View className="mt-3 flex-row items-center gap-1">
              <Text style={{ color: surface.action }} className="font-nunito text-xs font-extrabold">
                {translate('learn.open_collections')}
              </Text>
              <ChevronRightIcon width={15} height={15} color={surface.action} />
            </View>
          </View>

          <ExpoImage
            accessible={false}
            source={require('../../assets/images/snapy-reading.png')}
            style={{ width: 84, height: 84 }}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
        </Pressable>

        {/* Grouped Practice Modes */}
        <View className="overflow-hidden rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface">
          {practiceActivities.map((item, idx) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              accessibilityHint={item.description}
              onPress={() => router.push(item.route as Href)}
              className={`min-h-[72px] flex-row items-center gap-3.5 px-4 py-3.5 active:bg-pressed ${
                idx > 0 ? 'border-t border-line' : ''
              }`}
            >
              <View className={`size-11 items-center justify-center rounded-2xl ${item.iconBg}`}>
                {item.icon}
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-nunito text-base font-black text-mascot-navy dark:text-white">
                  {item.title}
                </Text>
                <Text className="mt-0.5 font-inter text-xs/4 text-neutral-500 dark:text-neutral-400" numberOfLines={2}>
                  {item.description}
                </Text>
              </View>
              <ChevronRightIcon width={18} height={18} color={surface.textMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export default LearnScreen;
