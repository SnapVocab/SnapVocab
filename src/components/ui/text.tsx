import type { TextProps, TextStyle } from 'react-native';
import type { TxKeyPath } from '@/lib/i18n';
import * as React from 'react';
import {
  I18nManager,
  Text as NNText,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';

import { twMerge } from 'tailwind-merge';
import { translate } from '@/lib/i18n';
import { defaultTextColors } from './text-colors';

type Props = {
  className?: string;
  tx?: TxKeyPath;
} & TextProps;

export function Text({ className = '', style, tx, children, ...props }: Props) {
  const { fontScale } = useWindowDimensions();
  const useNativeLineMetrics =
    Platform.OS === 'android' && fontScale > 1 && props.allowFontScaling !== false;
  const textStyle = React.useMemo(
    () =>
      twMerge(
        `font-inter text-base/relaxed font-normal ${defaultTextColors(className)}`,
        className,
      ),
    [className],
  );

  const nStyle = React.useMemo(
    () =>
      StyleSheet.flatten([
        {
          writingDirection: I18nManager.isRTL ? 'rtl' : 'ltr',
        },
        style,
        // Android scales text nonlinearly. Let the font measure wrapped lines and Vietnamese diacritics.
        useNativeLineMetrics && { lineHeight: undefined, includeFontPadding: true },
      ]) as TextStyle,
    [style, useNativeLineMetrics],
  );
  return (
    <NNText className={textStyle} style={nStyle} {...props}>
      {tx ? translate(tx) : children}
    </NNText>
  );
}
