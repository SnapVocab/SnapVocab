import type { LookupResultDTO } from '@/features/lookup/types';
import type {
  SchemaAttributeDTO,
  TemplateDTO,
  TopicSchemaDTO,
} from '@/features/template-builder/types';

/** Roles belong to the selected template, not to an attribute's display name. */
export function withTemplateRoles(schema: TopicSchemaDTO, template?: TemplateDTO): TopicSchemaDTO {
  const roles = new Map(
    template?.elements.flatMap(element =>
      element.field?.semanticRole
        ? [[element.field.schemaAttributeId, element.field.semanticRole] as const]
        : [],
    ) ?? [],
  );
  return {
    ...schema,
    groups: schema.groups.map(group => ({
      ...group,
      attributes: group.attributes.map(attribute => ({
        ...attribute,
        semanticRole: roles.get(attribute.attributeId) ?? null,
      })),
    })),
  };
}

function distinctText(values: (string | undefined)[], separator: string): string {
  return [...new Set(values.map(value => value?.trim()).filter(Boolean))].join(separator);
}

function nativeTranslations(data: LookupResultDTO): string[] {
  const translations = (data.translations ?? [])
    .filter(item => !item.langCode || item.langCode === data.langCode)
    .map(item => item.translation?.trim())
    .filter((text): text is string => !!text);
  const values = translations.length
    ? translations
    : (data.meanings ?? [])
        .filter(item => item.definitionLang === data.langCode)
        .map(item => item.definition?.trim())
        .filter((text): text is string => !!text);
  return [...new Set(values)];
}

function valueFor(attribute: SchemaAttributeDTO, data: LookupResultDTO, index?: number): string {
  if (attribute.dataType !== 'TEXT') return '';
  switch (attribute.semanticRole) {
    case 'TARGET_WORD':
      return data.word ?? '';
    case 'NATIVE_TRANSLATION':
      return nativeTranslations(data).join('; ');
    case 'PHONETIC':
      return data.pronunciations?.find(item => item.ipa?.trim())?.ipa?.trim() ?? '';
    case 'PART_OF_SPEECH':
    case 'DEFINITION':
    case 'EXAMPLE_SENTENCE': {
      const key =
        attribute.semanticRole === 'DEFINITION'
          ? 'definition'
          : attribute.semanticRole === 'PART_OF_SPEECH'
            ? 'pos'
            : 'example';
      // Older templates only have one text slot. Keep every distinct value there.
      return index === undefined
        ? distinctText(
            (data.meanings ?? []).map(item => item[key]),
            '\n',
          )
        : (data.meanings?.[index]?.[key]?.trim() ?? '');
    }
    default:
      return '';
  }
}

/** Fill only empty fields. Preserve custom groups and every value already entered. */
export function prefillLookup(
  schema: TopicSchemaDTO,
  previous: Record<string, any>,
  data: LookupResultDTO,
): Record<string, any> {
  const next = { ...previous };
  for (const group of schema.groups) {
    if (!group.multiple) {
      const row = { ...previous[group.name] };
      for (const attribute of group.attributes) {
        if (
          row[attribute.name] === undefined ||
          row[attribute.name] === null ||
          row[attribute.name] === ''
        ) {
          const value = valueFor(attribute, data);
          if (value) row[attribute.name] = value;
        }
      }
      next[group.name] = row;
      continue;
    }
    const rows: Record<string, any>[] = Array.isArray(previous[group.name])
      ? previous[group.name]
      : [];
    // Word translations have no sense ID. Never zip them with the definitions array.
    const translation = group.attributes.find(
      attr => attr.semanticRole === 'NATIVE_TRANSLATION' && attr.dataType === 'TEXT',
    );
    if (
      translation &&
      !group.attributes.some(
        attr => attr.semanticRole === 'DEFINITION' || attr.semanticRole === 'EXAMPLE_SENTENCE',
      )
    ) {
      const existing = new Set(rows.map(row => String(row[translation.name] ?? '').trim()));
      const missing = nativeTranslations(data).filter(text => !existing.has(text));
      const filled = rows.map(row =>
        !isBlank(row[translation.name]) || !missing.length
          ? { ...row }
          : { ...row, [translation.name]: missing.shift() },
      );
      next[group.name] = [...filled, ...missing.map(text => ({ [translation.name]: text }))];
      continue;
    }
    // Only create rows that have data for this group's bound fields. A word can
    // have many definitions and no examples at all.
    const senseFields = group.attributes.filter(
      attr =>
        attr.semanticRole === 'DEFINITION' ||
        attr.semanticRole === 'EXAMPLE_SENTENCE' ||
        attr.semanticRole === 'PART_OF_SPEECH',
    );
    // Dictionaries repeat the same sentence under several senses; an examples-only group would get it once per sense.
    const seen = new Set<string>();
    const candidates = senseFields.length
      ? (data.meanings ?? [])
          .map((_, index) => index)
          .filter(index => {
            const values = senseFields.map(attribute => {
              const value = valueFor(attribute, data, index);
              return attribute.semanticRole === 'EXAMPLE_SENTENCE' && senseFields.length === 1
                ? value
                    .toLowerCase()
                    .replace(/[\s.!?…]+$/u, '')
                    .replace(/\s+/g, ' ')
                : value;
            });
            const key = values.join('\u0000');
            if (!values.some(Boolean) || seen.has(key)) return false;
            seen.add(key);
            return true;
          })
      : group.attributes.some(attribute => !!valueFor(attribute, data))
        ? [0]
        : [];
    const unified = group.name === 'examples' && translation?.name === 'native_translation';
    const filledMeanings = unified ? rows.filter(row => !isBlank(row.native_translation)) : [];
    const definition = senseFields.find(attr => attr.semanticRole === 'DEFINITION');
    const nativeAt = (index: number) => {
      const sense = data.meanings?.[index];
      return unified &&
        definition &&
        !definition.required &&
        sense?.definitionLang === data.langCode
        ? sense?.definition?.trim()
        : undefined;
    };
    const existing = new Set(filledMeanings.map(row => row.native_translation?.trim()));
    const pending = candidates.filter(index => !existing.has(nativeAt(index)));
    const count = Math.max(rows.length, pending.length + filledMeanings.length);
    let candidateIndex = 0;
    next[group.name] = Array.from({ length: count }, (_, index) => {
      const row = { ...rows[index] };
      if (unified && !isBlank(row.native_translation)) return row;
      const candidate = pending[candidateIndex++];
      // Keep a native definition with its own example and POS, in the field read by quizzes.
      const native = candidate === undefined ? undefined : nativeAt(candidate);
      if (native && definition && isBlank(row[definition.name])) {
        row.native_translation = native;
        existing.add(native);
      }
      for (const attribute of group.attributes) {
        if (unified && attribute.name === 'native_translation') continue;
        if (attribute === definition && row.native_translation && unified) continue;
        if (
          row[attribute.name] === undefined ||
          row[attribute.name] === null ||
          row[attribute.name] === ''
        ) {
          const value = candidate === undefined ? '' : valueFor(attribute, data, candidate);
          row[attribute.name] = value || (attribute.dataType === 'BOOLEAN' ? false : '');
        }
      }
      return row;
    });
    if (unified) {
      // Dictionary translations lack a sense ID. Do not attach them to an unrelated example.
      for (const text of nativeTranslations(data)) {
        if (!existing.has(text)) next[group.name].push({ native_translation: text });
      }
    }
  }
  return next;
}

/** Key of one form field: `group::attr` (single group) or `group:row:attr` (repeating group). */
function fieldKey(group: string, attribute: string, row?: number) {
  return row === undefined ? `${group}::${attribute}` : `${group}:${row}:${attribute}`;
}

function isBlank(value: unknown) {
  return value === undefined || value === null || value === '' || value === false;
}

/** What a dictionary fill wrote: the fields that were blank before it and hold a value after it. */
type FormData = Record<string, any>;

type Filled = Record<string, string>;

export function filledFields(schema: TopicSchemaDTO, before: FormData, after: FormData): Filled {
  const filled: Filled = {};
  for (const group of schema.groups) {
    if (!group.multiple) {
      for (const attribute of group.attributes) {
        const value = after[group.name]?.[attribute.name];
        if (isBlank(before[group.name]?.[attribute.name]) && !isBlank(value))
          filled[fieldKey(group.name, attribute.name)] = value;
      }
      continue;
    }
    const rows: Record<string, any>[] = Array.isArray(after[group.name]) ? after[group.name] : [];
    const previous: Record<string, any>[] = Array.isArray(before[group.name])
      ? before[group.name]
      : [];
    rows.forEach((row, index) => {
      for (const attribute of group.attributes) {
        if (isBlank(previous[index]?.[attribute.name]) && !isBlank(row[attribute.name]))
          filled[fieldKey(group.name, attribute.name, index)] = row[attribute.name];
      }
    });
  }
  return filled;
}

/**
 * Takes back an earlier dictionary fill before filling for another word: fields still holding
 * exactly what the fill wrote are emptied (the learner's own edits stay), and repeating rows left
 * empty are dropped. The target word
 * itself is never cleared: it is what the learner just picked.
 */
export function withoutFill(schema: TopicSchemaDTO, data: FormData, filled: Filled): FormData {
  if (Object.keys(filled).length === 0) return data;
  const next = { ...data };
  for (const group of schema.groups) {
    const clear = (attribute: SchemaAttributeDTO, value: unknown, row?: number) =>
      attribute.semanticRole !== 'TARGET_WORD' &&
      filled[fieldKey(group.name, attribute.name, row)] === value;
    if (!group.multiple) {
      const row = { ...data[group.name] };
      for (const attribute of group.attributes) {
        if (clear(attribute, row[attribute.name]))
          row[attribute.name] = attribute.dataType === 'BOOLEAN' ? false : '';
      }
      next[group.name] = row;
      continue;
    }
    const rows: Record<string, any>[] = Array.isArray(data[group.name]) ? data[group.name] : [];
    next[group.name] = rows
      .map((row, index) => {
        const copy = { ...row };
        for (const attribute of group.attributes) {
          if (clear(attribute, copy[attribute.name], index))
            copy[attribute.name] = attribute.dataType === 'BOOLEAN' ? false : '';
        }
        return copy;
      })
      .filter(row => group.attributes.some(attribute => !isBlank(row[attribute.name])));
  }
  return next;
}
