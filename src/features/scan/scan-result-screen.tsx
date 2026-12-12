import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { ScanFailure } from './scan-errors';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BackButton,
  Button,
  FocusAwareStatusBar,
  Mascot,
  Pressable,
  SafeAreaView,
  showErrorMessage,
  Text,
  View,
} from '@/components/ui';
import { CameraIcon, ChevronRightIcon } from '@/components/ui/icons';
import { useSurface } from '@/components/ui/surface';
import { SaveDestinationBar } from '@/features/learn/components/save-destination-bar';
import { sanitizeWordList } from '@/features/story/utils';
import { translate } from '@/lib/i18n';
import { useScanStatus, useStartScan } from './api';
import { DetectedItemCard } from './components/detected-item-card';
import { DetectionImage } from './components/detection-image';
import { ScanFailed } from './components/scan-failed';
import { ScanWaiting } from './components/scan-waiting';
import { ScanWordSheet } from './components/scan-word-sheet';
import { boxColor } from './display';
import { scanFailureMessageKey, toScanFailure } from './scan-errors';
import { useScanSave } from './use-scan-save';

type Params = {
  requestId: string;
  imageUri?: string;
  mimeType?: string;
};

export function ScanResultScreen() {
  const params = useLocalSearchParams<Params>();
  return <ScanResultContent key={params.requestId} params={params} />;
}

function ScanResultContent({ params }: { params: Params }) {
  const surface = useSurface();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [requestId, setRequestId] = useState(params.requestId);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [acceptedAt, setAcceptedAt] = useState(() => Date.now());
  const scrollRef = useRef<ScrollView>(null);
  const wordSheetRef = useRef<BottomSheetModal>(null);
  // Card y is measured inside the list, so the list's own y is added when scrolling.
  const listOffset = useRef(0);
  const cardOffsets = useRef<Record<number, number>>({});

  const scan = useScanStatus(requestId);
  const resubmit = useStartScan();
  const backToCamera = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const retry = () => {
    if (!params.imageUri) {
      backToCamera();
      return;
    }
    resubmit.mutate(
      { uri: params.imageUri, mimeType: params.mimeType },
      {
        onSuccess: data => {
          setSelectedIndex(null);
          save.reset();
          setAcceptedAt(Date.now());
          setRequestId(data.requestId);
        },
        onError: error => showErrorMessage(translate(scanFailureMessageKey(toScanFailure(error)))),
      },
    );
  };

  const selectFromImage = (index: number) => {
    setSelectedIndex(index);
    const y = cardOffsets.current[index];
    if (y !== undefined)
      scrollRef.current?.scrollTo({ y: Math.max(0, listOffset.current + y - 12), animated: true });
  };

  const data = scan.data;
  const imageUri = params.imageUri || data?.imageUrl;
  let failure: ScanFailure | null = null;
  if (data?.status === 'FAILED') failure = data.errorCode ?? 'UNKNOWN';
  else if (scan.isError && !data) failure = toScanFailure(scan.error);

  const result = data?.status === 'DONE' ? data.result : null;
  const items = result?.items ?? [];
  const save = useScanSave(requestId, items);
  const allLow = items.length > 0 && items.every(item => item.reliability === 'LOW');
  const storyWords = sanitizeWordList(
    items.map(it => it.word?.word).filter((w): w is string => Boolean(w)),
  );

  const header = (
    <View className="h-14 flex-row items-center border-b border-line bg-surface px-4">
      <BackButton onPress={backToCamera} testID="scan-result-back" />
      <Text
        className="flex-1 text-center font-nunito text-lg font-extrabold text-mascot-navy dark:text-white"
        tx="scan.result.title"
      />
      {/* Same width as the back button so the title is truly centred. */}
      <View className="size-10" />
    </View>
  );

  if (failure) {
    return (
      <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background" edges={['top', 'bottom']}>
        <FocusAwareStatusBar />
        {header}
        <ScanFailed
          failure={failure}
          retrying={resubmit.isPending}
          // Failed poll (e.g. network): poll again. Failed scan: re-submit the photo.
          onRetry={data?.status === 'FAILED' ? retry : () => scan.refetch()}
          onBackToCamera={backToCamera}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }} className="flex-1 bg-background" edges={['top']}>
      <FocusAwareStatusBar />
      {header}

      <ScrollView
        // A new key when results land remounts the list at the top; scrolling
        // imperatively raced the layout of the new content and was ignored.
        key={result ? `result-${requestId}` : `waiting-${requestId}`}
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {imageUri ? (
          <DetectionImage
            imageUri={imageUri}
            result={result}
            selectedIndex={selectedIndex}
            onSelect={selectFromImage}
          />
        ) : null}

        {result && items.length > 0 && (
          <View className="mt-5 gap-1 px-1">
            <Text
              accessibilityRole="header"
              className="font-nunito text-lg font-extrabold text-foreground"
            >
              {translate('scan.result.found', { count: items.length })}
            </Text>
            <Text className="text-sm text-muted-foreground" tx="scan.result.open_meanings" />
          </View>
        )}

        {!result && (
          <ScanWaiting
            status={data?.status}
            startedAt={data?.createdAt ? Date.parse(data.createdAt) : acceptedAt}
            onCancel={backToCamera}
          />
        )}

        {result && items.length === 0 && (
          <View className="items-center px-4 py-8">
            <Mascot pose="sad" className="mb-4 size-28" />
            <Text
              className="mb-2 text-center font-nunito text-xl font-extrabold text-mascot-navy dark:text-white"
              tx="scan.result.empty_title"
            />
            <Text
              className="mb-6 text-center text-sm/6 text-neutral-600 dark:text-neutral-300"
              tx="scan.result.empty_subtitle"
            />
            <Button tx="scan.result.try_other" onPress={backToCamera} className="px-6" />
          </View>
        )}

        {allLow && (
          <View className="mt-4 items-center rounded-2xl border border-reward-200 bg-reward-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
            <Text
              className="mb-1 text-center font-nunito text-base font-extrabold text-amber-900 dark:text-amber-200"
              tx="scan.result.all_low_title"
            />
            <Text
              className="text-center text-[13px]/5 text-amber-800 dark:text-amber-100"
              tx="scan.result.all_low_subtitle"
            />
          </View>
        )}

        {items.length > 0 && (
          <View
            className="mt-3 gap-3"
            onLayout={e => {
              listOffset.current = e.nativeEvent.layout.y;
            }}
          >
            {items.map((item, index) => (
              <View
                // eslint-disable-next-line react/no-array-index-key -- fixed order per result
                key={index}
                onLayout={e => {
                  cardOffsets.current[index] = e.nativeEvent.layout.y;
                }}
              >
                <DetectedItemCard
                  item={item}
                  color={boxColor(index)}
                  selected={selectedIndex === index}
                  onPress={() => {
                    setSelectedIndex(index);
                    wordSheetRef.current?.present();
                  }}
                  saveState={save.saveStates[index] ?? 'idle'}
                  onSave={() => void save.saveOne(index, item)}
                  onOpenForm={() => void save.openForm(item)}
                />
              </View>
            ))}
          </View>
        )}

        {storyWords.length >= 3 && (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/story',
                params: { source: 'SCAN', words: storyWords.slice(0, 12).join(',') },
              } as any)
            }
            className="mt-4 min-h-12 flex-row items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 active:bg-pressed"
          >
            <Text
              className="flex-1 font-nunito text-sm font-extrabold text-foreground"
              tx="story.scan_1tap_title"
            />
            <ChevronRightIcon width={18} height={18} color={surface.textMuted} />
          </Pressable>
        )}
      </ScrollView>

      {items.length > 0 && (
        <View
          style={{ paddingBottom: insets.bottom + 12 }}
          className="gap-2 border-t border-line bg-surface px-4 pt-2"
        >
          <SaveDestinationBar
            destination={save.destination}
            onChange={save.changeDestination}
            disabled={save.busy}
          />
          <View className="flex-row gap-3">
            <Button
              label={
                save.bulkIndexes.length > 0
                  ? translate('scan.result.save_count', { count: save.bulkIndexes.length })
                  : save.savedCount > 0
                    ? translate('scan.result.saved_count', { count: save.savedCount })
                    : translate('scan.result.save_one_by_one')
              }
              onPress={() => void save.saveAll()}
              loading={save.savingAll}
              disabled={save.bulkIndexes.length === 0 || save.busy}
              testID="scan-save-all"
              className="h-auto min-h-14 flex-1 py-3"
              textClassName="shrink"
            />
            <Button
              variant="white"
              icon={<CameraIcon color={surface.textMuted} />}
              accessibilityLabel={translate('scan.result.retake')}
              onPress={backToCamera}
              testID="scan-retake-button"
              size="icon"
              className="size-14"
            />
          </View>
        </View>
      )}
      <ScanWordSheet
        sheetRef={wordSheetRef}
        item={selectedIndex === null ? null : (items[selectedIndex] ?? null)}
      />
    </SafeAreaView>
  );
}
