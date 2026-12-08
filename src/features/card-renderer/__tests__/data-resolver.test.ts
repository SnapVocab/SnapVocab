import type { BuilderField } from '../types';
import { resolveFieldValue } from '../utils/data-resolver';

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
