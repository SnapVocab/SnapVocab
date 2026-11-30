// A text colour utility (text-red-500, text-on-brand, text-[#17330B], text-white/70),
// not a size, an alignment or a wrap mode.
const COLOR
  = /^text-(?!(?:xs|sm|base|lg|xl|\d+xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)(?:\/|$)|\[\d|\[length:)/;

/**
 * Text's default colours, applied only where the caller leaves them open.
 * A screen that colours its text for light mode alone keeps that colour in dark mode
 * instead of being forced white: the text may sit on a fixed light surface (DM-12).
 */
export function defaultTextColors(className: string) {
  const classes = className.split(/\s+/);
  const light = classes.some(c => COLOR.test(c));
  const dark = classes.some(c => c.startsWith('dark:') && COLOR.test(c.slice(5)));
  return [light ? '' : 'text-black', light || dark ? '' : 'dark:text-white'].filter(Boolean).join(' ');
}
