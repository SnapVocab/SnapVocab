import type { useMyWords } from '@/features/my-words/api';
import { useRouter } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';
import { Pressable, Text, useSurface } from '@/components/ui';
import { BookIcon, CameraIcon, ChevronRightIcon, SearchIcon } from '@/components/ui/icons';
import { formatCount } from '@/lib/format-count';
import { getLanguage, translate } from '@/lib/i18n';

const MAX_RECENT_CHIPS = 4;

export function HomeMyWordsCard({ query }: { query: ReturnType<typeof useMyWords> }) {
  const router = useRouter();
  const surface = useSurface();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 360 || fontScale > 1.2;
  const actionStyle = `min-h-12 flex-row items-center justify-center gap-2 rounded-xl px-3 py-2 active:bg-pressed ${stack ? '' : 'flex-1'}`;
  const firstPage = query.data?.pages[0];
  const recentWords = firstPage?.data.slice(0, MAX_RECENT_CHIPS) ?? [];
  const total = firstPage?.meta.total;

  return (
    <View className="mb-3 gap-2 rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface p-4">
      <View className="flex-row items-center gap-2">
        <BookIcon width={22} height={22} color={surface.action} />
        <Text
          accessibilityRole="header"
          className="flex-1 font-nunito text-lg font-black text-mascot-navy dark:text-white"
          tx="home.word_tools"
        />
      </View>
      <View className={stack ? 'gap-2' : 'flex-row gap-2'}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translate('home.capture_word')}
          onPress={() => router.navigate('/camera')}
          className={`${actionStyle} bg-primary-50 dark:bg-primary-500/15`}
        >
          <CameraIcon width={20} height={20} color={surface.action} />
          <Text
            className="shrink text-center font-nunito font-extrabold text-mascot-navy dark:text-white"
            tx="home.capture_word"
          />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translate('home.search_action')}
          accessibilityHint={translate('home.search_action_hint')}
          onPress={() => router.push('/lookup')}
          className={`${actionStyle} bg-surface-raised`}
        >
          <SearchIcon width={20} height={20} color={surface.action} />
          <Text
            className="shrink text-center font-nunito font-extrabold text-mascot-navy dark:text-white"
            tx="home.search_action"
          />
        </Pressable>
      </View>
      <View className="mt-1 h-px bg-line" />
      <Pressable
        onPress={() => router.push('/my-words')}
        accessibilityRole="button"
        accessibilityLabel={translate('my_words.open')}
        testID="home-my-words-card"
        className="min-h-12 flex-row items-center gap-2 rounded-lg py-1 active:bg-pressed"
      >
        <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-x-2">
          <Text
            className="font-nunito text-base font-black text-mascot-navy dark:text-white"
            tx="my_words.title"
          />
          {total !== undefined && (
            <Text className="font-inter text-sm text-neutral-600 dark:text-neutral-300">
              {translate('home.my_words_count', { count: formatCount(total, getLanguage()) })}
            </Text>
          )}
        </View>
        <ChevronRightIcon color={surface.action} width={20} height={20} />
      </Pressable>
      {query.isError && (
        <Pressable
          accessibilityRole="button"
          onPress={() => void query.refetch()}
          className="min-h-12 justify-center rounded-xl bg-surface-raised px-3 py-2 active:bg-pressed"
        >
          <Text className="text-sm text-neutral-700 dark:text-neutral-200" tx="home.words_error" />
          <Text
            className="font-nunito font-extrabold text-primary-700 dark:text-primary-300"
            tx="study_limits.retry"
          />
        </Pressable>
      )}
      {!firstPage && !query.isError && (
        <Text
          accessibilityState={{ busy: true }}
          className="text-sm text-neutral-600 dark:text-neutral-300"
          tx="home.words_loading"
        />
      )}
      {query.isSuccess && total === 0 && (
        <Text
          className="text-sm text-neutral-600 dark:text-neutral-300"
          tx="home.my_words_empty_hint"
        />
      )}
      {recentWords.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {recentWords.map(item => (
            <Pressable
              key={item.id}
              onPress={() =>
                router.push({
                  pathname: '/word-detail',
                  params: { id: String(item.id), word: item.word },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={translate('my_words.open_word', { word: item.word })}
              className="min-h-12 max-w-full justify-center rounded-xl bg-primary-50 px-3 py-1 active:bg-pressed dark:bg-primary-500/15"
            >
              <Text className="font-nunito text-sm font-extrabold text-mascot-navy dark:text-white">
                {item.word}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
