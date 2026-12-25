import type { DynamicCardRendererProps } from './types';
import * as React from 'react';
import { View } from 'react-native';
import { templateDTOToBuilderSections } from '@/features/template-builder/mappers';
import { CardFace } from './components/card-face';
import { CardMedia } from './components/card-media';
import { FlipCardContainer } from './components/flip-card-container';
import { extraCardMedia } from './utils/data-resolver';

export function DynamicCardRenderer({
  template,
  schema,
  frontSections: passedFrontSections,
  backSections: passedBackSections,
  data,
  side,
  onFlip,
  isInteractive = true,
  className = '',
  minHeight = 420,
  frameUrl,
  maxHeight,
  onFrameError,
}: DynamicCardRendererProps) {
  // 1. Resolve Front & Back sections from template & schema or use passed sections
  const { frontSections, backSections } = React.useMemo(() => {
    if (passedFrontSections && passedBackSections) {
      return {
        frontSections: passedFrontSections,
        backSections: passedBackSections,
      };
    }

    return templateDTOToBuilderSections(template, schema as any);
  }, [template, schema, passedFrontSections, passedBackSections]);

  return (
    <View className={`w-full ${className}`}>
      <FlipCardContainer
        side={side}
        onFlip={onFlip}
        isInteractive={isInteractive}
        minHeight={minHeight}
        frameUrl={frameUrl}
        maxHeight={maxHeight}
        onFrameError={onFrameError}
        frontContent={
          <CardFace
            side="FRONT"
            sections={frontSections}
            data={data}
            schema={schema}
            isInteractive={isInteractive}
          />
        }
        backContent={
          <CardFace
            side="BACK"
            sections={backSections}
            data={data}
            schema={schema}
            isInteractive={isInteractive}
          />
        }
      />
      {!isInteractive &&
        extraCardMedia(data, [...frontSections, ...backSections]).map(key => (
          <View key={key} className="mt-3">
            <CardMedia type={key.includes('/audio/') ? 'AUDIO' : 'IMAGE'} value={key} />
          </View>
        ))}
    </View>
  );
}

export default DynamicCardRenderer;
