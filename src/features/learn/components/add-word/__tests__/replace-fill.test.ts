import type { LookupResultDTO } from '@/features/lookup/types';
import type { TopicSchemaDTO } from '@/features/template-builder/types';
import { initializeFormData } from '../add-word-helpers';
import { filledFields, prefillLookup, withoutFill } from '../lookup-prefill';

jest.mock('@/lib/i18n', () => ({ translate: (key: string) => key }));

const schema: TopicSchemaDTO = {
  topicId: 1,
  groups: [
    { groupId: 1, name: 'main', label: 'Main', multiple: false, position: 0, attributes: [
      { attributeId: 1, name: 'word', label: 'Word', dataType: 'TEXT', required: true, position: 0, semanticRole: 'TARGET_WORD' },
      { attributeId: 2, name: 'meaning', label: 'Meaning', dataType: 'TEXT', required: false, position: 1, semanticRole: 'NATIVE_TRANSLATION' },
      { attributeId: 3, name: 'ipa', label: 'IPA', dataType: 'TEXT', required: false, position: 2, semanticRole: 'PHONETIC' },
    ] },
    { groupId: 2, name: 'senses', label: 'Senses', multiple: true, position: 1, attributes: [
      { attributeId: 4, name: 'definition', label: 'Definition', dataType: 'TEXT', required: false, position: 0, semanticRole: 'DEFINITION' },
    ] },
  ],
};

const apple = { word: 'apple', langCode: 'vi', translations: [{ translation: 'quả táo' }], pronunciations: [{ ipa: '/ˈæp.əl/' }], meanings: [{ definition: 'a round fruit' }, { definition: 'a tree' }] } as unknown as LookupResultDTO;
const pear = { word: 'pear', langCode: 'vi', translations: [{ translation: 'quả lê' }], pronunciations: [{ ipa: '/peər/' }], meanings: [{ definition: 'a sweet fruit' }] } as unknown as LookupResultDTO;

/** One pick the way useAddWordForm does it: take back the last fill, fill again, remember it. */
type Picked = { data: Record<string, any>; filled: Record<string, string> };

function pick({ data, filled }: Picked, entry: LookupResultDTO, typed: string) {
  const typedIn = { ...data, main: { ...data.main, word: typed } };
  const base = withoutFill(schema, typedIn, filled);
  const next = prefillLookup(schema, base, entry);
  return { data: next, filled: filledFields(schema, base, next) };
}

describe('picking another word in the add-word form', () => {
  it('replaces the first word\'s meaning, phonetics and senses instead of keeping them', () => {
    const first = pick({ data: initializeFormData(schema), filled: {} }, apple, 'apple');
    expect(first.data.main).toEqual({ word: 'apple', meaning: 'quả táo', ipa: '/ˈæp.əl/' });
    expect(first.data.senses).toHaveLength(2);

    const second = pick(first, pear, 'pear');
    expect(second.data.main).toEqual({ word: 'pear', meaning: 'quả lê', ipa: '/peər/' });
    expect(second.data.senses).toEqual([{ definition: 'a sweet fruit' }]);
  });

  it('keeps what the learner edited after the first fill', () => {
    const first = pick({ data: initializeFormData(schema), filled: {} }, apple, 'apple');
    const edited = { ...first.data, main: { ...first.data.main, meaning: 'táo (nghĩa của tôi)' } };

    const second = pick({ data: edited, filled: first.filled }, pear, 'pear');
    expect(second.data.main.meaning).toBe('táo (nghĩa của tôi)');
    expect(second.data.main.ipa).toBe('/peər/');
  });
});
