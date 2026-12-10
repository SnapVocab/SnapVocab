import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function ShopModalBackdrop({
  children,
  sheet = false,
}: {
  children: ReactNode;
  sheet?: boolean;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)' }}>
      <View className={sheet ? 'flex-1 justify-end' : 'flex-1 items-center justify-center p-5'}>
        {children}
      </View>
    </SafeAreaView>
  );
}
