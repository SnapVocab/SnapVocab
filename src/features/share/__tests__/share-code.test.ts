import i18n from '@/lib/i18n';
import { extractShareCode, SHARE_CODE_ALPHABET, shareMessage } from '../share-code';

beforeAll(async () => {
  await i18n.changeLanguage('vi');
});

describe('share code', () => {
  it('picks the code out of a pasted share message', () => {
    const message = shareMessage('SV-K7QM-4XPA', 'Body and Health', 'Trọng');
    expect(extractShareCode(message)).toBe('SV-K7QM-4XPA');
  });

  it('accepts the ways people type a code', () => {
    expect(extractShareCode('sv k7qm 4xpa')).toBe('SV-K7QM-4XPA');
    expect(extractShareCode('SVK7QM4XPA')).toBe('SV-K7QM-4XPA');
    expect(extractShareCode(' k7qm-4xpa ')).toBe('SV-K7QM-4XPA');
  });

  it('ignores text without a real code', () => {
    expect(extractShareCode('bộ từ TOEIC-2025 rất hay')).toBeNull();
    expect(extractShareCode('SV-K7QM-4XP0')).toBeNull();
    expect(extractShareCode('xin chào')).toBeNull();
    expect(extractShareCode('')).toBeNull();
  });

  it('never uses characters that are easy to misread', () => {
    for (const c of '01ILO')
      expect(SHARE_CODE_ALPHABET).not.toContain(c);
  });

  it('writes the message as code, collection and owner, with no link', () => {
    const message = shareMessage('SV-K7QM-4XPA', 'Body and Health', 'Trọng');
    expect(message).toBe('SV-K7QM-4XPA · bộ từ “Body and Health” của Trọng\nNhập mã trong app SnapVocab để học cùng nhé!');
    expect(message).not.toMatch(/https?:|snapvocab:\/\//);
    expect(shareMessage('SV-K7QM-4XPA', 'Kitchen')).toContain('SV-K7QM-4XPA · bộ từ “Kitchen”\n');
  });
});
