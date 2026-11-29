import { defaultTextColors } from './text-colors';

describe('text default colours (Dark Mode audit DM-12)', () => {
  it('uses both defaults when the caller sets no colour', () => {
    expect(defaultTextColors('font-bold text-sm text-center')).toBe('text-black dark:text-white');
    expect(defaultTextColors('text-base/relaxed text-[15px]')).toBe('text-black dark:text-white');
  });

  it('keeps a light-only colour in dark mode instead of forcing white', () => {
    for (const c of ['text-mascot-navy', 'text-on-brand', 'text-[#17330B]', 'text-white/70', 'text-neutral-500'])
      expect(defaultTextColors(`font-bold ${c}`)).toBe('');
  });

  it('fills only the light default when the caller gives a dark colour alone', () => {
    expect(defaultTextColors('dark:text-neutral-200')).toBe('text-black');
  });

  it('adds nothing when both are given', () => {
    expect(defaultTextColors('text-mascot-navy dark:text-white')).toBe('');
  });
});
