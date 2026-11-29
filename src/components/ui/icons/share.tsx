import { createIcon } from './create-icon';

/** Three connected dots, the usual "share" sign. */
export const ShareIcon = createIcon({
  viewBox: '0 0 24 24',
  elements: [
    { cx: 18, cy: 5, r: 3, stroke: '#000', strokeWidth: 2 },
    { cx: 6, cy: 12, r: 3, stroke: '#000', strokeWidth: 2 },
    { cx: 18, cy: 19, r: 3, stroke: '#000', strokeWidth: 2 },
    { d: 'M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98', stroke: '#000', strokeWidth: 2, strokeLinecap: 'round' },
  ],
});
