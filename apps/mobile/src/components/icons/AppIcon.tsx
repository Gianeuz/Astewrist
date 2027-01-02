import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import { ICON_PATHS, type AppIconName, type IconPrimitive } from './iconPaths';

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const BASE_STYLE: ViewStyle = { flexShrink: 0 };

function renderNativePrimitive(primitive: IconPrimitive, color: string, index: number) {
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
      return <Path key={index} d={primitive.d} {...shared} />;
    case 'circle':
      return <Circle key={index} cx={primitive.cx} cy={primitive.cy} r={primitive.r} {...shared} />;
    case 'ellipse':
      return (
        <Ellipse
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
        <Rect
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
        <Line
          key={index}
          x1={primitive.x1}
          y1={primitive.y1}
          x2={primitive.x2}
          y2={primitive.y2}
          {...shared}
        />
      );
    case 'polyline':
      return <Polyline key={index} points={primitive.points} {...shared} />;
    case 'polygon':
      return <Polygon key={index} points={primitive.points} {...shared} />;
  }
}

export const AppIcon = React.memo(function AppIcon({
  name,
  size = 24,
  color = '#000000',
  style,
}: AppIconProps) {
  const spec = ICON_PATHS[name];
  if (!spec) return null;

  return (
    <Svg
      width={size}
      height={size}
      viewBox={spec.viewBox}
      style={style ? [BASE_STYLE, style] : BASE_STYLE}
      accessible={false}
      importantForAccessibility="no"
      pointerEvents="none"
    >
      {spec.primitives.map((primitive, index) => renderNativePrimitive(primitive, color, index))}
    </Svg>
  );
});
