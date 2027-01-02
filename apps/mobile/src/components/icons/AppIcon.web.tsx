import React, { type CSSProperties } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { ICON_PATHS, type AppIconName, type IconPrimitive } from './iconPaths';

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const BASE_SVG_STYLE: CSSProperties = {
  display: 'block',
  flexShrink: 0,
  pointerEvents: 'none',
};

function toWebSvgStyle(style: StyleProp<ViewStyle> | undefined): CSSProperties {
  if (!style) return BASE_SVG_STYLE;
  const flat = StyleSheet.flatten(style);
  if (!flat) return BASE_SVG_STYLE;

  const out: CSSProperties = { ...BASE_SVG_STYLE };

  if (flat.flexShrink !== undefined) out.flexShrink = flat.flexShrink;
  if (flat.opacity !== undefined) out.opacity = flat.opacity as CSSProperties['opacity'];
  if (flat.alignSelf !== undefined && flat.alignSelf !== 'auto') {
    out.alignSelf = flat.alignSelf;
  }

  if (flat.margin !== undefined) out.margin = flat.margin as CSSProperties['margin'];
  if (flat.marginVertical !== undefined) {
    out.marginTop = flat.marginVertical as CSSProperties['marginTop'];
    out.marginBottom = flat.marginVertical as CSSProperties['marginBottom'];
  }
  if (flat.marginHorizontal !== undefined) {
    out.marginLeft = flat.marginHorizontal as CSSProperties['marginLeft'];
    out.marginRight = flat.marginHorizontal as CSSProperties['marginRight'];
  }
  if (flat.marginTop !== undefined) out.marginTop = flat.marginTop as CSSProperties['marginTop'];
  if (flat.marginRight !== undefined) {
    out.marginRight = flat.marginRight as CSSProperties['marginRight'];
  }
  if (flat.marginBottom !== undefined) {
    out.marginBottom = flat.marginBottom as CSSProperties['marginBottom'];
  }
  if (flat.marginLeft !== undefined) {
    out.marginLeft = flat.marginLeft as CSSProperties['marginLeft'];
  }
  if (flat.marginStart !== undefined) {
    out.marginInlineStart = flat.marginStart as CSSProperties['marginInlineStart'];
  }
  if (flat.marginEnd !== undefined) {
    out.marginInlineEnd = flat.marginEnd as CSSProperties['marginInlineEnd'];
  }
  if (flat.position !== undefined) out.position = flat.position as CSSProperties['position'];
  if (flat.top !== undefined) out.top = flat.top as CSSProperties['top'];
  if (flat.right !== undefined) out.right = flat.right as CSSProperties['right'];
  if (flat.bottom !== undefined) out.bottom = flat.bottom as CSSProperties['bottom'];
  if (flat.left !== undefined) out.left = flat.left as CSSProperties['left'];
  if (flat.zIndex !== undefined) out.zIndex = flat.zIndex;

  if (typeof flat.transform === 'string') {
    out.transform = flat.transform;
  } else if (Array.isArray(flat.transform)) {
    const parts: string[] = [];
    for (const item of flat.transform) {
      if (!item || typeof item !== 'object') continue;
      for (const [key, val] of Object.entries(item)) {
        if (typeof val === 'number' && (key === 'translateX' || key === 'translateY')) {
          parts.push(`${key}(${val}px)`);
        } else {
          parts.push(`${key}(${String(val)})`);
        }
      }
    }
    if (parts.length > 0) out.transform = parts.join(' ');
  }

  return out;
}

function renderWebPrimitive(primitive: IconPrimitive, color: string, index: number) {
  const fill = primitive.fill === 'none' ? 'none' : color;
  const stroke = primitive.stroke === 'currentColor' ? color : undefined;
  const shared = {
    fill,
    stroke,
    strokeWidth: primitive.strokeWidth,
    strokeLinecap: primitive.strokeLinecap,
    strokeLinejoin: primitive.strokeLinejoin,
    strokeMiterlimit: primitive.strokeMiterlimit,
  };

  switch (primitive.tag) {
    case 'path':
      return <path key={index} d={primitive.d} {...shared} />;
    case 'circle':
      return <circle key={index} cx={primitive.cx} cy={primitive.cy} r={primitive.r} {...shared} />;
    case 'ellipse':
      return (
        <ellipse
          key={index}
          cx={primitive.cx}
          cy={primitive.cy}
          rx={primitive.rx}
          ry={primitive.ry}
          {...shared}
        />
      );
    case 'rect':
      return (
        <rect
          key={index}
          x={primitive.x}
          y={primitive.y}
          width={primitive.width}
          height={primitive.height}
          rx={primitive.rx}
          ry={primitive.ry}
          {...shared}
        />
      );
    case 'line':
      return (
        <line
          key={index}
          x1={primitive.x1}
          y1={primitive.y1}
          x2={primitive.x2}
          y2={primitive.y2}
          {...shared}
        />
      );
    case 'polyline':
      return <polyline key={index} points={primitive.points} {...shared} />;
    case 'polygon':
      return <polygon key={index} points={primitive.points} {...shared} />;
  }
}

export const AppIcon = React.memo(function AppIcon({
  name,
  size = 24,
  color = 'currentColor',
  style,
}: AppIconProps) {
  const spec = ICON_PATHS[name];
  if (!spec) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox={spec.viewBox}
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      focusable="false"
      style={toWebSvgStyle(style)}
    >
      {spec.primitives.map((primitive, index) => renderWebPrimitive(primitive, color, index))}
    </svg>
  );
});
