import type { TemplateDTO } from './types';

export function selectTemplate(templates?: TemplateDTO[], activeId?: number | null) {
  return (
    templates?.find(template => template.id === activeId) ??
    templates?.find(template => template.isDefault) ??
    templates?.[0]
  );
}
