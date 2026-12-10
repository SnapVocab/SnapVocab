import { View } from 'react-native';
import { Pressable, Text, useSurface } from '@/components/ui';
import { CloseIcon } from '@/components/ui/icons';
import { translate } from '@/lib/i18n';

type Props = {
  current: number;
  total: number;
  label: string;
  onExit: () => void;
};

export function QuizProgressHeader({ current, total, label, onExit }: Props) {
  const surface = useSurface();
  return (
    <View className="flex-row items-center gap-3 border-b border-line bg-background px-4 py-1">
      <Pressable
        onPress={onExit}
        accessibilityRole="button"
        accessibilityLabel={translate('quiz.exit')}
        className="-ml-2 size-12 items-center justify-center rounded-full active:bg-pressed"
      >
        <CloseIcon size={24} color={surface.textMuted} />
      </Pressable>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, now: current, max: total }}
        className="h-2 flex-1 overflow-hidden rounded-full bg-line"
      >
        <View
          className="h-full rounded-full bg-brand"
          style={{ width: `${total ? (current / total) * 100 : 0}%` }}
        />
      </View>
      <Text
        accessible={false}
        className="font-nunito text-[15px] font-extrabold text-muted-foreground tabular-nums"
      >
        {`${current}/${total}`}
      </Text>
    </View>
  );
}
