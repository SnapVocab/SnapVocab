import type { MissionSummary, SegmentKind, StatusSegment } from '../model';
import * as React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { translate } from '@/lib/i18n';

const SEGMENT_COLOR: Record<SegmentKind, string> = {
  claimed: '#7DD634',
  ready: '#FFC42E',
  progress: '#439CFF',
  empty: 'transparent',
  expired: '#94A3B8',
};
const celebrating = require('@assets/images/mascot/actions/snapy-an-mung-trimmed.png');
const jumping = require('@assets/images/mascot/actions/snapy-nhay-len-trimmed.png');
const thinking = require('@assets/images/mascot/actions/snapy-suy-nghi-trimmed.png');

const styles = StyleSheet.create({
  mascot: { width: 80, height: 88 },
  compactMascot: { width: 64, height: 72 },
});

export function SnapyStage({
  summary,
  segments,
  ended,
  compact,
}: {
  summary: MissionSummary;
  segments: StatusSegment[];
  ended: boolean;
  compact: boolean;
}) {
  const victory = summary.allClaimed;
  return (
    <View
      testID={victory ? 'missions-victory-stage' : 'missions-snapy-stage'}
      className="flex-row items-center gap-3 p-4"
    >
      <Image
        source={victory ? celebrating : ended ? thinking : jumping}
        resizeMode="contain"
        accessible={false}
        style={compact ? styles.compactMascot : styles.mascot}
      />
      <View className="flex-1 gap-2">
        <Text
          className={`font-nunito text-[21px] leading-[26px] font-black ${victory ? 'text-primary-700 dark:text-[#B8F25D]' : 'text-mascot-navy dark:text-white'}`}
        >
          {victory
            ? translate('missions.victory_title', { total: summary.totalCount })
            : translate(ended ? 'missions.ended_headline' : 'missions.today_title')}
        </Text>
        {!victory && (
          <>
            <View
              accessible
              accessibilityRole="progressbar"
              accessibilityLabel={translate('missions.completed_count')}
              accessibilityValue={{ min: 0, max: summary.totalCount, now: summary.completedCount }}
              className="flex-row gap-1.5"
            >
              {segments.map(seg => (
                <View
                  key={seg.id}
                  className="h-3 flex-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
                >
                  <View
                    style={{
                      width: `${seg.fillPercent}%`,
                      backgroundColor: SEGMENT_COLOR[seg.kind],
                    }}
                    className="h-full rounded-full"
                  />
                </View>
              ))}
            </View>
            <Text className="font-nunito text-sm font-extrabold text-mascot-navy dark:text-white">
              {translate('missions.stage_progress', {
                done: summary.completedCount,
                total: summary.totalCount,
              })}
              {summary.readyCount > 0 &&
                ` · ${translate('missions.legend_ready', { count: summary.readyCount })}`}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
