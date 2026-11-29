import { translate } from '@/lib/i18n';

/** Mirrors the backend's ShareCodes: 8 characters with no 0/O or 1/I/L, shown as "SV-K7QM-4XPA". */
export const SHARE_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// No lookbehind: "SV" must start the text or follow a non-alphanumeric character.
const WITH_PREFIX = /(?:^|[^A-Z0-9])SV[\s\-_.]*([A-Z0-9]{4})[\s\-_.]*([A-Z0-9]{4})(?![A-Z0-9])/g;
const BARE = /^([A-Z0-9]{4})[\s\-_.]*([A-Z0-9]{4})$/;

function valid(code: string) {
  return code.length === 8 && [...code].every(c => SHARE_CODE_ALPHABET.includes(c));
}

/**
 * "SV-K7QM-4XPA" from whatever the learner typed or pasted: the whole share message, lower case, spaces or no
 * dashes. Null when there is no code in it. The server reads the text the same way.
 */
export function extractShareCode(input: string): string | null {
  const text = input.toUpperCase().trim();
  for (const match of text.matchAll(WITH_PREFIX)) {
    const code = match[1] + match[2];
    if (valid(code))
      return displayShareCode(code);
  }
  const bare = BARE.exec(text);
  if (bare && valid(bare[1] + bare[2]))
    return displayShareCode(bare[1] + bare[2]);
  return null;
}

function displayShareCode(code: string) {
  return `SV-${code.slice(0, 4)}-${code.slice(4)}`;
}

/** The text sent with the code: no link, just the code and whose collection it is. */
export function shareMessage(code: string, collectionName: string, ownerName?: string | null) {
  const line = ownerName
    ? translate('share.message_line', { code, name: collectionName, owner: ownerName })
    : translate('share.message_line_anonymous', { code, name: collectionName });
  return `${line}\n${translate('share.message_hint')}`;
}
