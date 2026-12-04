import type { MissionCategory } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const artwork = {
  RETENTION: (
    <>
      <Path d="M12.9 2.6 C13.5 6.7 10.8 7.6 11.6 10.8 C13.8 10.3 15.2 8.8 15.7 7.1 C18.2 9.5 20.1 12.2 19.6 15.6 C19.1 19.3 16.4 21.4 12 21.4 C7.5 21.4 4.2 18.3 4.4 14.1 C4.6 9.9 7.3 7.4 8.9 5.9 C8.7 7.6 8.8 8.6 9.3 9.2 C10.1 7.7 12.1 5.8 12.9 2.6 Z" stroke="none" fill="#FFB352" />
      <Path d="M12.9 2.6 C13.5 6.7 10.8 7.6 11.6 10.8 C13.8 10.3 15.2 8.8 15.7 7.1 C18.2 9.5 20.1 12.2 19.6 15.6 C19.1 19.3 16.4 21.4 12 21.4 C7.5 21.4 4.2 18.3 4.4 14.1 C4.6 9.9 7.3 7.4 8.9 5.9 C8.7 7.6 8.8 8.6 9.3 9.2 C10.1 7.7 12.1 5.8 12.9 2.6 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M12.7 13.3 C12.6 15.1 15.3 15.4 15.1 17.4 C15 19 13.9 19.9 12.2 19.9 C10.7 19.9 9.5 19 9.5 17.6 C9.5 16.1 11.1 15.1 12.7 13.3 Z" stroke="none" fill="#FFF5DE" />
    </>
  ),
  SCAN: (
    <>
      <Path d="M4.6 7.4 H7.2 L8.7 4.6 H14.3 L16 7.4 H19.5 Q21.4 7.4 21.4 9.3 V17.8 Q21.4 19.7 19.4 19.7 H4.7 Q2.6 19.7 2.6 17.7 V9.4 Q2.6 7.4 4.6 7.4 Z" stroke="none" fill="#FFB352" />
      <Path d="M4.6 7.4 H7.2 L8.7 4.6 H14.3 L16 7.4 H19.5 Q21.4 7.4 21.4 9.3 V17.8 Q21.4 19.7 19.4 19.7 H4.7 Q2.6 19.7 2.6 17.7 V9.4 Q2.6 7.4 4.6 7.4 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Circle cx="12.2" cy="13.2" r="4" stroke="none" fill="#FFF5DE" />
      <Circle cx="12.2" cy="13.2" r="4" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Circle cx="18.2" cy="10.2" r="0.95" stroke="none" fill="#1D3547" />
    </>
  ),
  VOCABULARY: (
    <>
      <Path d="M6.2 3.5 H18.1 Q19.2 3.5 19.2 4.6 V17.4 H7.1 Q5.2 17.4 5.2 18.9 Q5.2 20.4 7.1 20.4 H19.2 M5.2 18.9 V5.4 Q5.2 3.5 7 3.5 Z" stroke="none" fill="#FFF5DE" />
      <Path d="M6.2 3.5 H18.1 Q19.2 3.5 19.2 4.6 V17.4 H7.1 Q5.2 17.4 5.2 18.9 Q5.2 20.4 7.1 20.4 H19.2 M5.2 18.9 V5.4 Q5.2 3.5 7 3.5 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M5.3 6 Q5.3 4.3 6.8 4.3 H8 V16.7 H7 Q6 16.7 5.3 17.1 Z" stroke="none" fill="#FFB352" />
      <Path d="M10.2 13.6 L12.8 7.7 Q13.1 7.1 13.4 7.7 L16 13.6 M11.1 11.9 H15.1" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
    </>
  ),
  QUIZ: (
    <>
      <Path d="M5.4 4.5 H18.6 Q21 4.5 21 7 V14.2 Q21 16.6 18.4 16.6 H11.8 L6.8 20.2 V16.6 H5.5 Q3 16.6 3 14.1 V7 Q3 4.5 5.4 4.5 Z" stroke="none" fill="#FFF5DE" />
      <Path d="M5.4 4.5 H18.6 Q21 4.5 21 7 V14.2 Q21 16.6 18.4 16.6 H11.8 L6.8 20.2 V16.6 H5.5 Q3 16.6 3 14.1 V7 Q3 4.5 5.4 4.5 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M6 7.7 H10.6 V12.3 H6 Z" stroke="none" fill="#FFB352" />
      <Path d="M6.7 10.1 L8.4 11.7 L11.7 8.2 M14.5 10 H17.8" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
    </>
  ),
  SRS: (
    <>
      <Path d="M4.1 6 L14.7 3.4 Q16.2 3 16.6 4.5 L19.1 14.6 Q19.4 15.9 18.1 16.3 L6.8 19.2 Q5.5 19.5 5.1 18.1 L2.7 8 Q2.3 6.4 4.1 6 Z" stroke="none" fill="#FFB352" />
      <Path d="M4.1 6 L14.7 3.4 Q16.2 3 16.6 4.5 L19.1 14.6 Q19.4 15.9 18.1 16.3 L6.8 19.2 Q5.5 19.5 5.1 18.1 L2.7 8 Q2.3 6.4 4.1 6 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M9.1 7.7 H19.3 Q21.2 7.7 21.2 9.4 V18.7 Q21.2 20.5 19.4 20.5 H9 Q7.4 20.5 7.4 18.6 V9.4 Q7.4 7.7 9.1 7.7 Z" stroke="none" fill="#FFF5DE" />
      <Path d="M9.1 7.7 H19.3 Q21.2 7.7 21.2 9.4 V18.7 Q21.2 20.5 19.4 20.5 H9 Q7.4 20.5 7.4 18.6 V9.4 Q7.4 7.7 9.1 7.7 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M11.2 16.8 H14.8 C16.6 16.8 17.4 15.7 17.4 14.3 C17.4 12.9 16.5 12 14.9 12 H11.7 M13.5 10.2 L11.5 12 L13.5 13.9" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
    </>
  ),
  PRONUNCIATION: (
    <>
      <Path d="M12 3 Q15.4 3 15.4 6.4 V10.6 Q15.4 14 12 14 Q8.6 14 8.6 10.6 V6.4 Q8.6 3 12 3 Z" stroke="none" fill="#FFB352" />
      <Path d="M12 3 Q15.4 3 15.4 6.4 V10.6 Q15.4 14 12 14 Q8.6 14 8.6 10.6 V6.4 Q8.6 3 12 3 Z" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
      <Path d="M5.6 10.8 C5.6 14.6 8.4 17.4 12 17.4 C15.6 17.4 18.4 14.6 18.4 10.8 M12 17.4 V20.8 M8.8 20.8 H15.2" fill="none" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" stroke="#1D3547" />
    </>
  ),
  SHOP: (
    <Path d="M4 8h16l-1 12H5L4 8ZM8.5 8V6a3.5 3.5 0 0 1 7 0v2" fill="#FFF5DE" stroke="#1D3547" strokeWidth={1.65} strokeLinejoin="round" />
  ),
};

export function MissionIcon({ category, size = 32 }: { category: MissionCategory; size?: number }) {
  const icon = artwork[category === 'FLASHCARD' ? 'SRS' : category];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="rounded-lg dark:bg-[#FFF5DE]">
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        {icon ?? <Circle cx={12} cy={12} r={7} fill="#FFF5DE" stroke="#1D3547" strokeWidth={1.65} />}
      </Svg>
    </View>
  );
}
