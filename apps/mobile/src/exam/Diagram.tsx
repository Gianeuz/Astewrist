import React from 'react';
import Svg, { Circle, G, Line, Rect, Text as Label } from 'react-native-svg';
import { useAppTheme } from '../components/ui';
import { isGraph, type Visual } from './visual';
export function Diagram({ visual }: { visual: Visual }) {
  const { colors: c } = useAppTheme();
  const { type, values } = visual;
  const nodes = [
    [32, 90],
    [145, 26],
    [145, 154],
    [258, 90],
  ];
  const graph = isGraph(type);
  const labels = graph ? ['AB', 'BD', 'AC', 'CD'] : ['A', 'B', 'C', 'D', 'E'];
  const max = Math.max(...values);
  return (
    <Svg
      width="100%"
      height={186}
      viewBox="0 0 290 180"
      accessible
      accessibilityLabel={labels.map((v, i) => v + ' ' + values[i]).join(', ')}
    >
      {graph ? (
        <G>
          {[
            [0, 1],
            [1, 3],
            [0, 2],
            [2, 3],
          ].map(([a, b], i) => {
            const [x, y] = nodes[a],
              [u, v] = nodes[b],
              mid = (x + u) / 2,
              h = (y + v) / 2;
            return (
              <G key={i}>
                <Line
                  x1={x}
                  y1={y}
                  x2={u}
                  y2={v}
                  stroke={i < 2 ? c.primary : c.success}
                  strokeWidth={3}
                />
                <Rect
                  x={mid - 16}
                  y={h - 13}
                  width={32}
                  height={26}
                  rx={8}
                  fill={c.surfaceElevated}
                  stroke={c.borderStrong}
                />
                <Label
                  fontFamily="Inter_700Bold"
                  x={mid}
                  y={h + 5}
                  textAnchor="middle"
                  fill={c.text}
                  fontSize={14}
                  fontWeight="bold"
                >
                  {values[i]}
                </Label>
              </G>
            );
          })}
          {nodes.map(([x, y], i) => (
            <G key={i}>
              <Circle
                cx={x}
                cy={y}
                r={20}
                fill={c.primarySoft}
                stroke={c.primary}
                strokeWidth={2}
              />
              <Label
                fontFamily="Inter_700Bold"
                x={x}
                y={y + 6}
                textAnchor="middle"
                fill={c.text}
                fontWeight="bold"
                fontSize={17}
              >
                {'ABCD'[i]}
              </Label>
            </G>
          ))}
        </G>
      ) : (
        <G>
          {[35, 75, 115, 155].map((y) => (
            <Line
              key={y}
              x1="6"
              x2="284"
              y1={y}
              y2={y}
              stroke={c.borderStrong}
              strokeDasharray="4 4"
            />
          ))}
          {values.map((v, i) => {
            const h = (120 * v) / max,
              x = 33 + i * 56;
            return (
              <G key={i}>
                <Rect
                  x={x - 17}
                  y={155 - h}
                  width={34}
                  height={h}
                  rx={6}
                  fill={i % 2 ? c.success : c.primary}
                />
                <Label
                  fontFamily="Inter_700Bold"
                  x={x}
                  y={146 - h}
                  textAnchor="middle"
                  fill={c.text}
                  fontWeight="bold"
                  fontSize={15}
                >
                  {v}
                </Label>
                <Label x={x} y="175" textAnchor="middle" fill={c.textSecondary} fontSize={13}>
                  {labels[i]}
                </Label>
              </G>
            );
          })}
        </G>
      )}
    </Svg>
  );
}
