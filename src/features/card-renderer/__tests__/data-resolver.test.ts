import type { BuilderField } from '../types';
import { extraCardMedia, resolveFieldValue } from '../utils/data-resolver';

const definition: BuilderField = {
  id: 'definition',
  schemaAttributeId: 1,
  attributeName: 'meaning',
  groupName: 'meaning',
  fieldLabel: 'English definition',
  semanticRole: 'DEFINITION',
  required: false,
  hideIfEmpty: true,
  audioAction: false,
  fontSize: 'M',
  alignment: 'LEFT',
  color: '#111827',
  dataType: 'TEXT',
  column: 1,
};

const image = 'https://example.com/vocabulary/chemist.webp';

describe('resolveFieldValue', () => {
  it('keeps each definition with its own example, including older example-only rows', () => {
    const card = {
      main: { definition: 'Old definition' },
      examples: [
        { pos: 'noun', definition: 'a container', content: 'Fill the bottle.' },
        { pos: 'verb', definition: 'to put into bottles' },
        { content: 'An older example.' },
      ],
    };
    const field = {
      ...definition,
      groupName: 'examples',
      groupMultiple: true,
      attributeName: 'definition',
    };
    const sentence: BuilderField = {
      ...field,
      attributeName: 'content',
      semanticRole: 'EXAMPLE_SENTENCE',
    };
    expect(resolveFieldValue(field, card, 1).text).toBe('to put into bottles');
    expect(resolveFieldValue(sentence, card, 1).isEmpty).toBe(true);
    expect(resolveFieldValue(field, card, 2).isEmpty).toBe(true);
    expect(resolveFieldValue(sentence, card, 2).text).toBe('An older example.');
  });

  it('leaves the definition empty when the meaning group only contains an image', () => {
    const card = { main: { word: 'chemist' }, meaning: { image } };
    expect(resolveFieldValue(definition, card)).toMatchObject({ text: '', isEmpty: true });
    expect(
      resolveFieldValue(
        { ...definition, attributeName: 'image', semanticRole: 'IMAGE', dataType: 'IMAGE' },
        card,
      ),
    ).toMatchObject({ text: image, isEmpty: false, isImage: true });
  });

  it('leaves the definition empty when a nested group has no definition', () => {
    const card = { groups: { main: { word: 'chemist' }, meaning: { image } } };
    expect(resolveFieldValue(definition, card)).toMatchObject({ text: '', isEmpty: true });
  });

  it.each([
    { meaning: { meaning: 'A person trained in chemistry.', image } },
    { main: { meaning: 'A person trained in chemistry.' } },
    { meaning: 'A person trained in chemistry.' },
  ])('renders a definition stored as text', card => {
    expect(resolveFieldValue(definition, card)).toMatchObject({
      text: 'A person trained in chemistry.',
      isEmpty: false,
    });
  });

  it('uses an available alias when a direct value is a group', () => {
    const card = { meaning: { meaning: { image }, definition: 'A person trained in chemistry.' } };
    expect(resolveFieldValue(definition, card)).toMatchObject({
      text: 'A person trained in chemistry.',
      isEmpty: false,
    });
  });
});

it('does not borrow a translation from the other repeatable group', () => {
  const field = { ...definition, attributeName: 'translation', groupMultiple: true };
  const data = { translations: [{ translation: 'ngân hàng' }], examples: [{ content: 'A bank.' }] };
  expect(
    resolveFieldValue({ ...field, groupName: 'examples', semanticRole: null }, data).isEmpty,
  ).toBe(true);
  expect(
    resolveFieldValue(
      { ...field, groupName: 'translations', semanticRole: 'NATIVE_TRANSLATION' },
      { examples: [{ translation: 'Một ngân hàng.' }] },
    ).isEmpty,
  ).toBe(true);
});

it('shows omitted uploads in preview without duplicating a template image', () => {
  const uri = 'cards/42/image/bank.jpg';
  const audio = 'cards/42/audio/bank.mp3';
  const data = { groups: { meaning: { image: uri }, examples: [{ audio }] } };
  expect(
    extraCardMedia(data, [
      {
        id: 'back',
        name: '',
        side: 'BACK',
        columns: 1,
        repeatable: false,
        fields: [{ ...definition, attributeName: 'image', dataType: 'IMAGE' }],
      },
    ]),
  ).toEqual([audio]);
});

it('keeps the word meaning separate from the translation of its example', () => {
  const data = {
    examples: [{ native_translation: 'ngân hàng' }, { translation: 'Tôi đến ngân hàng.' }],
  };
  const base = { ...definition, groupName: 'examples', groupMultiple: true };
  const meaning: BuilderField = {
    ...base,
    attributeName: 'native_translation',
    semanticRole: 'NATIVE_TRANSLATION',
  };
  const sentence: BuilderField = { ...base, attributeName: 'translation', semanticRole: null };
  expect(resolveFieldValue(meaning, data, 0).text).toBe('ngân hàng');
  expect(resolveFieldValue(sentence, data, 0).isEmpty).toBe(true);
  expect(resolveFieldValue(meaning, data, 1).isEmpty).toBe(true);
  expect(resolveFieldValue(sentence, data, 1).text).toBe('Tôi đến ngân hàng.');
});
