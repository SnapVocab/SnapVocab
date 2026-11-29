import { createIcon } from './create-icon';

/** Two overlapping sheets, the usual "copy" sign. */
export const CopyIcon = createIcon({
  viewBox: '0 0 24 24',
  elements: [
    { d: 'M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V9z', stroke: '#000', strokeWidth: 2, strokeLinejoin: 'round' },
    { d: 'M5 15H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1', stroke: '#000', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
  ],
});
