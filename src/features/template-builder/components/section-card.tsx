import type { BuilderField, BuilderSection, CardSide } from '../types';
import * as React from 'react';
import { View } from 'react-native';
import { Pressable, Text, useSurface } from '@/components/ui';
import { PlusIcon, SettingsIcon } from '@/components/ui/icons';
import { FieldItemCard } from './field-item-card';

type SectionCardProps = {
  section: BuilderSection;
  side: CardSide;
  onSectionSettingsPress: (section: BuilderSection) => void;
  onFieldPress: (field: BuilderField, sectionId: string) => void;
  onAddFieldPress: (sectionId: string, column?: 1 | 2) => void;
};

export function SectionCard({
  section,
  side,
  onSectionSettingsPress,
  onFieldPress,
  onAddFieldPress,
}: SectionCardProps) {
  const surface = useSurface();
  const isTwoColumns = section.columns === 2;
  const col1Fields = isTwoColumns ? section.fields.filter(f => f.column === 1) : section.fields;
  const col2Fields = isTwoColumns ? section.fields.filter(f => f.column === 2) : [];

  return (
    <View className="mb-4 rounded-2xl border-2 border-b-4 border-line border-b-edge bg-surface p-4">
      {/* Section Header */}
      <View className="flex-row items-center justify-between border-b border-line pb-3">
        <View className="flex-1 flex-row items-center">
          <Text
            className="font-nunito text-base font-black text-mascot-navy dark:text-white"
            numberOfLines={1}
          >
            {section.name}
          </Text>

          {section.repeatable && (
            <View className="ml-2 rounded-md bg-info-50 px-2 py-0.5 dark:bg-info-500/15">
              <Text
                tx="template_builder.repeatable_badge"
                className="font-inter text-[11px] font-extrabold text-info-700 dark:text-info-300"
              />
            </View>
          )}

          <View className="ml-2 rounded-md bg-surface-raised px-1.5 py-0.5">
            <Text
              tx={isTwoColumns ? 'template_builder.two_column_badge' : 'template_builder.one_column_badge'}
              className="font-inter text-[11px] font-semibold text-muted-foreground"
            />
          </View>
        </View>

        <Pressable
          onPress={() => onSectionSettingsPress(section)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={section.name}
          className="size-10 items-center justify-center rounded-xl bg-surface-raised active:bg-pressed"
        >
          <SettingsIcon color={surface.textMuted} width={16} height={16} />
        </Pressable>
      </View>

      {/* Section Fields Area */}
      <View className="mt-3">
        {isTwoColumns ? (
          <View className="flex-row gap-3">
            {/* Column 1 */}
            <View className="flex-1">
              <Text
                tx="template_builder.col1_left"
                className="mb-2 font-inter text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase"
              />
              <View className="gap-2">
                {col1Fields.map(field => (
                  <FieldItemCard
                    key={field.id}
                    field={field}
                    sectionId={section.id}
                    side={side}
                    onPress={() => onFieldPress(field, section.id)}
                    isCompact
                  />
                ))}
              </View>
              <Pressable
                onPress={() => onAddFieldPress(section.id, 1)}
                accessibilityRole="button"
                className="mt-2 min-h-11 flex-row items-center justify-center rounded-xl border border-dashed border-edge py-2.5 active:bg-pressed"
              >
                <PlusIcon color={surface.textMuted} width={14} height={14} />
                <Text
                  tx="template_builder.add_to_col1"
                  className="ml-1 font-inter text-[11px] font-bold text-muted-foreground"
                />
              </Pressable>
            </View>

            {/* Column 2 */}
            <View className="flex-1">
              <Text
                tx="template_builder.col2_right"
                className="mb-2 font-inter text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase"
              />
              <View className="gap-2">
                {col2Fields.map(field => (
                  <FieldItemCard
                    key={field.id}
                    field={field}
                    sectionId={section.id}
                    side={side}
                    onPress={() => onFieldPress(field, section.id)}
                    isCompact
                  />
                ))}
              </View>
              <Pressable
                onPress={() => onAddFieldPress(section.id, 2)}
                accessibilityRole="button"
                className="mt-2 min-h-11 flex-row items-center justify-center rounded-xl border border-dashed border-edge py-2.5 active:bg-pressed"
              >
                <PlusIcon color={surface.textMuted} width={14} height={14} />
                <Text
                  tx="template_builder.add_to_col2"
                  className="ml-1 font-inter text-[11px] font-bold text-muted-foreground"
                />
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="gap-2">
            {col1Fields.map(field => (
              <FieldItemCard
                key={field.id}
                field={field}
                sectionId={section.id}
                side={side}
                onPress={() => onFieldPress(field, section.id)}
              />
            ))}
            <Pressable
              onPress={() => onAddFieldPress(section.id, 1)}
              accessibilityRole="button"
              className="mt-1 min-h-11 flex-row items-center justify-center rounded-xl border border-dashed border-primary-500/40 bg-primary-50/70 py-3 active:bg-pressed dark:border-primary-500/30 dark:bg-primary-500/10"
            >
              <PlusIcon color={surface.action} width={16} height={16} />
              <Text
                tx="template_builder.add_field_to_section"
                className="ml-1.5 font-inter text-xs font-black text-action"
              />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}
