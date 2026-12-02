import type { LookupResultDTO } from '@/features/lookup/types';
import type { SchemaAttributeDTO, TemplateDTO, TopicSchemaDTO } from '@/features/template-builder/types';

/** Roles belong to the selected template, not to an attribute's display name. */
export function withTemplateRoles(schema: TopicSchemaDTO, template?: TemplateDTO): TopicSchemaDTO {
  const roles = new Map(template?.elements.flatMap(element => element.field?.semanticRole
    ? [[element.field.schemaAttributeId, element.field.semanticRole] as const] : []) ?? []);
  return {
    ...schema,
    groups: schema.groups.map(group => ({
      ...group,
      attributes: group.attributes.map(attribute => ({ ...attribute, semanticRole: roles.get(attribute.attributeId) ?? null })),
    })),
  };
}

function valueFor(attribute: SchemaAttributeDTO, data: LookupResultDTO, index = 0): string {
  if (attribute.dataType !== 'TEXT')
    return '';
  switch (attribute.semanticRole) {
    case 'TARGET_WORD': return data.word ?? '';
    case 'NATIVE_TRANSLATION': {
      const translation = data.translations?.find(item => item.translation?.trim()
        && (!item.langCode || item.langCode === data.langCode))?.translation?.trim();
      const nativeDefinition = data.meanings?.find(item =>
        item.definitionLang === data.langCode && item.definition?.trim())?.definition?.trim();
      return translation ?? nativeDefinition ?? '';
    }
    case 'PHONETIC': return data.pronunciations?.find(item => item.ipa?.trim())?.ipa?.trim() ?? '';
    case 'DEFINITION': return data.meanings?.[index]?.definition?.trim() ?? '';
    case 'EXAMPLE_SENTENCE': return data.meanings?.[index]?.example?.trim() ?? '';
    default: return '';
  }
}

/** Fill only empty fields. Preserve custom groups and every value already entered. */
export function prefillLookup(schema: TopicSchemaDTO, previous: Record<string, any>, data: LookupResultDTO): Record<string, any> {
  const next = { ...previous };
  for (const group of schema.groups) {
    if (!group.multiple) {
      const row = { ...previous[group.name] };
      for (const attribute of group.attributes) {
        if (row[attribute.name] === undefined || row[attribute.name] === null || row[attribute.name] === '') {
          const value = valueFor(attribute, data);
          if (value)
            row[attribute.name] = value;
        }
      }
      next[group.name] = row;
      continue;
    }
    const rows: Record<string, any>[] = Array.isArray(previous[group.name]) ? previous[group.name] : [];
    // Only create rows that have data for this group's bound fields. A word can
    // have many definitions and no examples at all.
    const hasDefinition = group.attributes.some(attr => attr.semanticRole === 'DEFINITION');
    const hasExample = group.attributes.some(attr => attr.semanticRole === 'EXAMPLE_SENTENCE');
    // Dictionaries repeat the same sentence under several senses; an examples-only group would get it once per sense.
    const seen = new Set<string>();
    const candidates = hasDefinition || hasExample
      ? (data.meanings ?? []).map((_, index) => index).filter((index) => {
          const values = group.attributes.map(attribute => valueFor(attribute, data, index)
            .toLowerCase()
            .replace(/[\s.!?…]+$/u, '')
            .replace(/\s+/g, ' '));
          const key = values.join('\u0000');
          if (!values.some(Boolean) || seen.has(key))
            return false;
          seen.add(key);
          return true;
        })
      : group.attributes.some(attribute => !!valueFor(attribute, data)) ? [0] : [];
    const count = Math.max(rows.length, candidates.length);
    next[group.name] = Array.from({ length: count }, (_, index) => {
      const row = { ...rows[index] };
      for (const attribute of group.attributes) {
        if (row[attribute.name] === undefined || row[attribute.name] === null || row[attribute.name] === '') {
          const value = candidates[index] === undefined ? '' : valueFor(attribute, data, candidates[index]);
          row[attribute.name] = value || (attribute.dataType === 'BOOLEAN' ? false : '');
        }
      }
      return row;
    });
  }
  return next;
}

/** Key of one field in the form data: `group::attr` for a single group, `group:row:attr` for a repeating one. */
function fieldKey(group: string, attribute: string, row?: number) {
  return row === undefined ? `${group}::${attribute}` : `${group}:${row}:${attribute}`;
}

function isBlank(value: unknown) {
  return value === undefined || value === null || value === '' || value === false;
}

/** What a dictionary fill wrote: the fields that were blank before it and hold a value after it. */
export function filledFields(schema: TopicSchemaDTO, before: Record<string, any>, after: Record<string, any>): Record<string, string> {
  const filled: Record<string, string> = {};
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
    const previous: Record<string, any>[] = Array.isArray(before[group.name]) ? before[group.name] : [];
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
 * Takes back an earlier dictionary fill before filling for another word: fields still holding exactly what the fill
 * wrote are emptied (the learner's own edits stay), and repeating rows left empty are dropped. The target word
 * itself is never cleared: it is what the learner just picked.
 */
export function withoutFill(schema: TopicSchemaDTO, data: Record<string, any>, filled: Record<string, string>): Record<string, any> {
  if (Object.keys(filled).length === 0)
    return data;
  const next = { ...data };
  for (const group of schema.groups) {
    const clear = (attribute: SchemaAttributeDTO, value: unknown, row?: number) =>
      attribute.semanticRole !== 'TARGET_WORD' && filled[fieldKey(group.name, attribute.name, row)] === value;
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
