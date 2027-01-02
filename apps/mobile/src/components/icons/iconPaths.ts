// Auto-generated from MIT-licensed Ionicons v8.1.1 by scripts/generate-svg-icons.mjs.
// Zero runtime dependencies. Re-run `node scripts/generate-svg-icons.mjs` when adding new icons.

export type SvgPaint = 'currentColor' | 'none';
export type SvgLineCap = 'butt' | 'round' | 'square';
export type SvgLineJoin = 'miter' | 'round' | 'bevel';

export interface SvgStrokeProps {
  /** Defaults to 'currentColor' when omitted, matching standard SVG fill semantics. */
  readonly fill?: SvgPaint;
  /** Defaults to 'none' when omitted, matching standard SVG stroke semantics. */
  readonly stroke?: SvgPaint;
  readonly strokeWidth?: number;
  readonly strokeLinecap?: SvgLineCap;
  readonly strokeLinejoin?: SvgLineJoin;
  readonly strokeMiterlimit?: number;
}

export type IconPrimitive =
  | ({ readonly tag: 'path'; readonly d: string } & SvgStrokeProps)
  | ({ readonly tag: 'circle'; readonly cx: number; readonly cy: number; readonly r: number } & SvgStrokeProps)
  | ({
      readonly tag: 'ellipse';
      readonly cx: number;
      readonly cy: number;
      readonly rx: number;
      readonly ry: number;
    } & SvgStrokeProps)
  | ({
      readonly tag: 'rect';
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx?: number;
      readonly ry?: number;
    } & SvgStrokeProps)
  | ({
      readonly tag: 'line';
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
    } & SvgStrokeProps)
  | ({ readonly tag: 'polyline'; readonly points: string } & SvgStrokeProps)
  | ({ readonly tag: 'polygon'; readonly points: string } & SvgStrokeProps);

export interface IconVectorSpec {
  readonly viewBox: string;
  readonly primitives: readonly IconPrimitive[];
}

export const ICON_PATHS = {
  "add": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 112v288M400 256H112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "alarm-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416.07 272a160 160 0 1 0-160 160 160 160 0 0 0 160-160ZM142.12 91.21A46.67 46.67 0 0 0 112 80l-2.79.08C83.66 81.62 64 104 64.07 131c0 13.21 4.66 19.37 10.88 27.23a4.55 4.55 0 0 0 3.24 1.77h.88a3.23 3.23 0 0 0 2.54-1.31L142.38 99a5.38 5.38 0 0 0 1.55-4 5.26 5.26 0 0 0-1.81-3.79ZM369.88 91.21A46.67 46.67 0 0 1 400 80l2.79.08C428.34 81.62 448 104 447.93 131c0 13.21-4.66 19.37-10.88 27.23a4.55 4.55 0 0 1-3.24 1.76h-.88a3.23 3.23 0 0 1-2.54-1.31L369.62 99a5.38 5.38 0 0 1-1.55-4 5.26 5.26 0 0 1 1.81-3.79Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M256.07 160v112h-80M416.07 432l-40-40M96.07 432l40-40","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "albums-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":64,"y":176,"width":384,"height":256,"rx":28.87,"ry":28.87,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M144 80h224M112 128h288","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "alert-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M250.26 166.05 256 288l5.73-121.95a5.74 5.74 0 0 0-5.79-6h0a5.74 5.74 0 0 0-5.68 6","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 367.91a20 20 0 1 1 20-20 20 20 0 0 1-20 20"},
    ],
  },
  "analytics-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m344 280 88-88M232 216l64 64M80 320l104-104","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":456,"cy":168,"r":24,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":320,"cy":304,"r":24,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":208,"cy":192,"r":24,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":56,"cy":344,"r":24,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "arrow-back-circle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M48 256c0 114.87 93.13 208 208 208s208-93.13 208-208S370.87 48 256 48 48 141.13 48 256m212.65-91.36a16 16 0 0 1 .09 22.63L208.42 240H342a16 16 0 0 1 0 32H208.42l52.32 52.73A16 16 0 1 1 238 347.27l-79.39-80a16 16 0 0 1 0-22.54l79.39-80a16 16 0 0 1 22.65-.09"},
    ],
  },
  "arrow-forward": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m268 112 144 144-144 144M392 256H100","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "arrow-forward-circle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M464 256c0-114.87-93.13-208-208-208S48 141.13 48 256s93.13 208 208 208 208-93.13 208-208m-212.65 91.36a16 16 0 0 1-.09-22.63L303.58 272H170a16 16 0 0 1 0-32h133.58l-52.32-52.73A16 16 0 1 1 274 164.73l79.39 80a16 16 0 0 1 0 22.54l-79.39 80a16 16 0 0 1-22.65.09"},
    ],
  },
  "arrow-forward-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M262.62 336 342 256l-79.38-80M330.97 256H170","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 448c106 0 192-86 192-192S362 64 256 64 64 150 64 256s86 192 192 192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
    ],
  },
  "arrow-undo": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 440a16 16 0 0 1-12.61-6.15c-22.86-29.27-44.07-51.86-73.32-67C335 352.88 301 345.59 256 344.23V424a16 16 0 0 1-27 11.57l-176-168a16 16 0 0 1 0-23.14l176-168A16 16 0 0 1 256 88v80.36c74.14 3.41 129.38 30.91 164.35 81.87C449.32 292.44 464 350.9 464 424a16 16 0 0 1-16 16"},
    ],
  },
  "arrow-undo-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M240 424v-96c116.4 0 159.39 33.76 208 96 0-119.23-39.57-240-208-240V88L64 256Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
    ],
  },
  "bar-chart-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M32 32v432a16 16 0 0 0 16 16h432","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":96,"y":224,"width":80,"height":192,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":240,"y":176,"width":80,"height":240,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":383.64,"y":112,"width":80,"height":304,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "battery-dead-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":31,"y":144,"width":400,"height":224,"rx":45.7,"ry":45.7,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"square","strokeMiterlimit":10},
      {"tag":"path","d":"M479 218.67v74.66","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "battery-half-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":32,"y":144,"width":400,"height":224,"rx":45.7,"ry":45.7,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"square","strokeMiterlimit":10},
      {"tag":"rect","x":85.69,"y":198.93,"width":154.31,"height":114.13,"rx":4,"ry":4,"stroke":"currentColor","strokeWidth":32,"strokeLinecap":"square","strokeMiterlimit":10},
      {"tag":"path","d":"M480 218.67v74.66","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "bluetooth-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m144 352 224-192L256 48v416l112-112-224-192","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "book": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M202.24 74C166.11 56.75 115.61 48.3 48 48a31.36 31.36 0 0 0-17.92 5.33A32 32 0 0 0 16 79.9V366c0 19.34 13.76 33.93 32 33.93 71.07 0 142.36 6.64 185.06 47a4.11 4.11 0 0 0 6.94-3V106.82a15.9 15.9 0 0 0-5.46-12A143 143 0 0 0 202.24 74M481.92 53.3A31.33 31.33 0 0 0 464 48c-67.61.3-118.11 8.71-154.24 26a143.3 143.3 0 0 0-32.31 20.78 15.93 15.93 0 0 0-5.45 12v337.13a3.93 3.93 0 0 0 6.68 2.81c25.67-25.5 70.72-46.82 185.36-46.81a32 32 0 0 0 32-32v-288a32 32 0 0 0-14.12-26.61"},
    ],
  },
  "book-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 160c16-63.16 76.43-95.41 208-96a15.94 15.94 0 0 1 16 16v288a16 16 0 0 1-16 16c-128 0-177.45 25.81-208 64-30.37-38-80-64-208-64-9.88 0-16-8.05-16-17.93V80a15.94 15.94 0 0 1 16-16c131.57.59 192 32.84 208 96M256 160v288","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "bookmark": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M400 480a16 16 0 0 1-10.63-4L256 357.41 122.63 476A16 16 0 0 1 96 464V96a64.07 64.07 0 0 1 64-64h192a64.07 64.07 0 0 1 64 64v368a16 16 0 0 1-16 16"},
    ],
  },
  "bookmark-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M352 48H160a48 48 0 0 0-48 48v368l144-128 144 128V96a48 48 0 0 0-48-48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "bug-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M370 378c28.89 23.52 46 46.07 46 86M142 378c-28.89 23.52-46 46.06-46 86M384 208c28.89-23.52 32-56.07 32-96M128 206c-28.89-23.52-32-54.06-32-94M464 288.13h-80M128 288.13H48M256 192v256","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 448c-70.4 0-128-57.6-128-128v-96.07c0-65.07 57.6-96 128-96h0c70.4 0 128 25.6 128 96V320c0 70.4-57.6 128-128 128","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M179.43 143.52a49.1 49.1 0 0 1-3.43-15.73A80 80 0 0 1 255.79 48h.42A80 80 0 0 1 336 127.79a41.9 41.9 0 0 1-3.12 14.3","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "bulb-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M304 384v-24c0-29 31.54-56.43 52-76 28.84-27.57 44-64.61 44-108 0-80-63.73-144-144-144a143.6 143.6 0 0 0-144 144c0 41.84 15.81 81.39 44 108 20.35 19.21 52 46.7 52 76v24M224 480h64M208 432h96M256 384V256","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M294 240s-21.51 16-38 16-38-16-38-16","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "calendar-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":48,"y":80,"width":416,"height":384,"rx":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"circle","cx":296,"cy":232,"r":24},
      {"tag":"circle","cx":376,"cy":232,"r":24},
      {"tag":"circle","cx":296,"cy":312,"r":24},
      {"tag":"circle","cx":376,"cy":312,"r":24},
      {"tag":"circle","cx":136,"cy":312,"r":24},
      {"tag":"circle","cx":216,"cy":312,"r":24},
      {"tag":"circle","cx":136,"cy":392,"r":24},
      {"tag":"circle","cx":216,"cy":392,"r":24},
      {"tag":"circle","cx":296,"cy":392,"r":24},
      {"tag":"path","d":"M128 48v32M384 48v32","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M464 160H48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
    ],
  },
  "chatbubble-ellipses-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M87.48 380c1.2-4.38-1.43-10.47-3.94-14.86a43 43 0 0 0-2.54-3.8 199.8 199.8 0 0 1-33-110C47.64 139.09 140.72 48 255.82 48 356.2 48 440 117.54 459.57 209.85a199 199 0 0 1 4.43 41.64c0 112.41-89.49 204.93-204.59 204.93-18.31 0-43-4.6-56.47-8.37s-26.92-8.77-30.39-10.11a31.1 31.1 0 0 0-11.13-2.07 30.7 30.7 0 0 0-12.08 2.43L81.5 462.78a16 16 0 0 1-4.66 1.22 9.61 9.61 0 0 1-9.58-9.74 16 16 0 0 1 .6-3.29Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"circle","cx":160,"cy":256,"r":32},
      {"tag":"circle","cx":256,"cy":256,"r":32},
      {"tag":"circle","cx":352,"cy":256,"r":32},
    ],
  },
  "checkbox": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M400 48H112a64.07 64.07 0 0 0-64 64v288a64.07 64.07 0 0 0 64 64h288a64.07 64.07 0 0 0 64-64V112a64.07 64.07 0 0 0-64-64m-35.75 138.29-134.4 160a16 16 0 0 1-12 5.71h-.27a16 16 0 0 1-11.89-5.3l-57.6-64a16 16 0 1 1 23.78-21.4l45.29 50.32 122.59-145.91a16 16 0 0 1 24.5 20.58"},
    ],
  },
  "checkmark": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416 128 192 384l-96-96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "checkmark-circle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 48C141.31 48 48 141.31 48 256s93.31 208 208 208 208-93.31 208-208S370.69 48 256 48m108.25 138.29-134.4 160a16 16 0 0 1-12 5.71h-.27a16 16 0 0 1-11.89-5.3l-57.6-64a16 16 0 1 1 23.78-21.4l45.29 50.32 122.59-145.91a16 16 0 0 1 24.5 20.58"},
    ],
  },
  "checkmark-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M352 176 217.6 336 160 272","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "checkmark-done-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M464 128 240 384l-96-96M144 384l-96-96M368 128 232 284","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "checkmark-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416 128 192 384l-96-96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "chevron-back": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M328 112 184 256l144 144","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "chevron-down": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m112 184 144 144 144-144","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "chevron-forward": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m184 112 144 144-144 144","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "chevron-up": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m112 328 144-144 144 144","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "close": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m289.94 256 95-95A24 24 0 0 0 351 127l-95 95-95-95a24 24 0 0 0-34 34l95 95-95 95a24 24 0 1 0 34 34l95-95 95 95a24 24 0 0 0 34-34Z"},
    ],
  },
  "close-circle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 48C141.31 48 48 141.31 48 256s93.31 208 208 208 208-93.31 208-208S370.69 48 256 48m75.31 260.69a16 16 0 1 1-22.62 22.62L256 278.63l-52.69 52.68a16 16 0 0 1-22.62-22.62L233.37 256l-52.68-52.69a16 16 0 0 1 22.62-22.62L256 233.37l52.69-52.68a16 16 0 0 1 22.62 22.62L278.63 256Z"},
    ],
  },
  "cloud-done-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M400 240c-8.89-89.54-71-144-144-144-69 0-113.44 48.2-128 96-60 6-112 43.59-112 112 0 66 54 112 120 112h260c55 0 100-27.44 100-88 0-59.82-53-85.76-96-88Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M317 208 209.2 336 163 284.8","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "cloud-offline-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M93.72 183.25C49.49 198.05 16 233.1 16 288c0 66 54 112 120 112h184.37M467.82 377.74C485.24 363.3 496 341.61 496 312c0-59.82-53-85.76-96-88-8.89-89.54-71-144-144-144-26.16 0-48.79 6.93-67.6 18.14","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M448 448 64 64","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "cloud-upload-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M320 367.79h76c55 0 100-29.21 100-83.6s-53-81.47-96-83.6c-8.89-85.06-71-136.8-144-136.8-69 0-113.44 45.79-128 91.2-60 5.7-112 43.88-112 106.4s54 106.4 120 106.4h56","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m320 255.79-64-64-64 64M256 448.21V207.79","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "code-slash-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M160 368 32 256l128-112M352 368l128-112-128-112M304 96l-96 320","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "color-palette-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M430.11 347.9c-6.6-6.1-16.3-7.6-24.6-9-11.5-1.9-15.9-4-22.6-10-14.3-12.7-14.3-31.1 0-43.8l30.3-26.9c46.4-41 46.4-108.2 0-149.2-34.2-30.1-80.1-45-127.8-45-55.7 0-113.9 20.3-158.8 60.1-83.5 73.8-83.5 194.7 0 268.5 41.5 36.7 97.5 55 152.9 55.4h1.7c55.4 0 110-17.9 148.8-52.4 14.4-12.7 11.99-36.6.1-47.7Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"circle","cx":144,"cy":208,"r":32},
      {"tag":"circle","cx":152,"cy":311,"r":32},
      {"tag":"circle","cx":224,"cy":144,"r":32},
      {"tag":"circle","cx":256,"cy":367,"r":48},
      {"tag":"circle","cx":328,"cy":144,"r":32},
    ],
  },
  "compass-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"m350.67 150.93-117.2 46.88a64 64 0 0 0-35.66 35.66l-46.88 117.2a8 8 0 0 0 10.4 10.4l117.2-46.88a64 64 0 0 0 35.66-35.66l46.88-117.2a8 8 0 0 0-10.4-10.4M256 280a24 24 0 1 1 24-24 24 24 0 0 1-24 24"},
    ],
  },
  "construct-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M436.67 184.11a27.17 27.17 0 0 1-38.3 0l-22.48-22.49a27.15 27.15 0 0 1 0-38.29l50.89-50.89a.85.85 0 0 0-.26-1.38C393.68 57 351.09 64.15 324.05 91c-25.88 25.69-27.35 64.27-17.87 98a27 27 0 0 1-7.67 27.14l-173 160.76a40.76 40.76 0 1 0 57.57 57.54l162.15-173.3a27 27 0 0 1 26.77-7.7c33.46 8.94 71.49 7.26 97.07-17.94 27.49-27.08 33.42-74.94 20.1-102.33a.85.85 0 0 0-1.36-.22Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"path","d":"M224 284c-17.48-17-25.49-24.91-31-30.29a18.24 18.24 0 0 1-3.33-21.35 20.8 20.8 0 0 1 3.5-4.62l15.68-15.29a18.7 18.7 0 0 1 5.63-3.87 18.11 18.11 0 0 1 20 3.62c5.45 5.29 15.43 15 33.41 32.52M317.07 291.3c40.95 38.1 90.62 83.27 110 99.41a13.46 13.46 0 0 1 .94 19.92L394.63 444a14 14 0 0 1-20.29-.76c-16.53-19.18-61.09-67.11-99.27-107","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m17.34 193.5 29.41-28.74a4.7 4.7 0 0 1 3.41-1.35 4.85 4.85 0 0 1 3.41 1.35h0a9.86 9.86 0 0 0 8.19 2.77c3.83-.42 7.92-1.6 10.57-4.12 6-5.8-.94-17.23 4.34-24.54a207 207 0 0 1 19.78-22.6c6-5.88 29.84-28.32 69.9-44.45A107.3 107.3 0 0 1 206.67 64c22.59 0 40 10 46.26 15.67a89.5 89.5 0 0 1 10.28 11.64 79 79 0 0 0-9.21-2.77 68.8 68.8 0 0 0-20-1.26c-13.33 1.09-29.41 7.26-38 14-13.9 11-19.87 25.72-20.81 44.71-.68 14.12 2.72 22.1 36.1 55.49a6.6 6.6 0 0 1-.34 9.16l-18.22 18a6.88 6.88 0 0 1-9.54.09c-21.94-21.94-36.65-33.09-45-38.16s-15.07-6.5-18.3-6.85a30.85 30.85 0 0 0-18.27 3.87 11.4 11.4 0 0 0-2.64 2 14.14 14.14 0 0 0 .42 20.08l1.71 1.6a4.63 4.63 0 0 1 0 6.64L71.73 246.6a4.7 4.7 0 0 1-3.41 1.4 4.86 4.86 0 0 1-3.41-1.35l-47.57-46.43a4.88 4.88 0 0 1 0-6.72","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "create-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M384 224v184a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V168a40 40 0 0 1 40-40h167.48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M459.94 53.25a16.06 16.06 0 0 0-23.22-.56L424.35 65a8 8 0 0 0 0 11.31l11.34 11.32a8 8 0 0 0 11.34 0l12.06-12c6.1-6.09 6.67-16.01.85-22.38M399.34 90 218.82 270.2a9 9 0 0 0-2.31 3.93L208.16 299a3.91 3.91 0 0 0 4.86 4.86l24.85-8.35a9 9 0 0 0 3.93-2.31L422 112.66a9 9 0 0 0 0-12.66l-9.95-10a9 9 0 0 0-12.71 0"},
    ],
  },
  "dice-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 341.37V170.61A32 32 0 0 0 432.11 143l-152-88.46a47.94 47.94 0 0 0-48.24 0L79.89 143A32 32 0 0 0 64 170.61v170.76A32 32 0 0 0 79.89 369l152 88.46a48 48 0 0 0 48.24 0l152-88.46A32 32 0 0 0 448 341.37","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m69 153.99 187 110 187-110M256 463.99v-200","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"ellipse","cx":256,"cy":152,"rx":24,"ry":16},
      {"tag":"ellipse","cx":208,"cy":296,"rx":16,"ry":24},
      {"tag":"ellipse","cx":112,"cy":328,"rx":16,"ry":24},
      {"tag":"ellipse","cx":304,"cy":296,"rx":16,"ry":24},
      {"tag":"ellipse","cx":400,"cy":240,"rx":16,"ry":24},
      {"tag":"ellipse","cx":304,"cy":384,"rx":16,"ry":24},
      {"tag":"ellipse","cx":400,"cy":328,"rx":16,"ry":24},
    ],
  },
  "document-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M256 56v120a32 32 0 0 0 32 32h120","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "document-text-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M256 56v120a32 32 0 0 0 32 32h120M176 288h160M176 368h160","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "download-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M336 176h40a40 40 0 0 1 40 40v208a40 40 0 0 1-40 40H136a40 40 0 0 1-40-40V216a40 40 0 0 1 40-40h40","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m176 272 80 80 80-80M256 48v288","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "ellipse": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 464c-114.69 0-208-93.31-208-208S141.31 48 256 48s208 93.31 208 208-93.31 208-208 208"},
    ],
  },
  "ellipse-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"circle","cx":256,"cy":256,"r":192,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "extension-puzzle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M413.66 246.1H386a2 2 0 0 1-2-2v-77.24A38.86 38.86 0 0 0 345.14 128H267.9a2 2 0 0 1-2-2V98.34c0-27.14-21.5-49.86-48.64-50.33a49.53 49.53 0 0 0-50.4 49.51V126a2 2 0 0 1-2 2H87.62A39.74 39.74 0 0 0 48 167.62V238a2 2 0 0 0 2 2h26.91c29.37 0 53.68 25.48 54.09 54.85.42 29.87-23.51 57.15-53.29 57.15H50a2 2 0 0 0-2 2v70.38A39.74 39.74 0 0 0 87.62 464H158a2 2 0 0 0 2-2v-20.93c0-30.28 24.75-56.35 55-57.06 30.1-.7 57 20.31 57 50.28V462a2 2 0 0 0 2 2h71.14A38.86 38.86 0 0 0 384 425.14v-78a2 2 0 0 1 2-2h28.48c27.63 0 49.52-22.67 49.52-50.4s-23.2-48.64-50.34-48.64","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "eye-off-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M432 448a15.92 15.92 0 0 1-11.31-4.69l-352-352a16 16 0 0 1 22.62-22.62l352 352A16 16 0 0 1 432 448M255.66 384c-41.49 0-81.5-12.28-118.92-36.5-34.07-22-64.74-53.51-88.7-91v-.08c19.94-28.57 41.78-52.73 65.24-72.21a2 2 0 0 0 .14-2.94L93.5 161.38a2 2 0 0 0-2.71-.12c-24.92 21-48.05 46.76-69.08 76.92a31.92 31.92 0 0 0-.64 35.54c26.41 41.33 60.4 76.14 98.28 100.65C162 402 207.9 416 255.66 416a239.1 239.1 0 0 0 75.8-12.58 2 2 0 0 0 .77-3.31l-21.58-21.58a4 4 0 0 0-3.83-1 204.8 204.8 0 0 1-51.16 6.47M490.84 238.6c-26.46-40.92-60.79-75.68-99.27-100.53C349 110.55 302 96 255.66 96a227.3 227.3 0 0 0-74.89 12.83 2 2 0 0 0-.75 3.31l21.55 21.55a4 4 0 0 0 3.88 1 192.8 192.8 0 0 1 50.21-6.69c40.69 0 80.58 12.43 118.55 37 34.71 22.4 65.74 53.88 89.76 91a.13.13 0 0 1 0 .16 310.7 310.7 0 0 1-64.12 72.73 2 2 0 0 0-.15 2.95l19.9 19.89a2 2 0 0 0 2.7.13 343.5 343.5 0 0 0 68.64-78.48 32.2 32.2 0 0 0-.1-34.78"},
      {"tag":"path","d":"M256 160a96 96 0 0 0-21.37 2.4 2 2 0 0 0-1 3.38l112.59 112.56a2 2 0 0 0 3.38-1A96 96 0 0 0 256 160M165.78 233.66a2 2 0 0 0-3.38 1 96 96 0 0 0 115 115 2 2 0 0 0 1-3.38Z"},
    ],
  },
  "eye-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M255.66 112c-77.94 0-157.89 45.11-220.83 135.33a16 16 0 0 0-.27 17.77C82.92 340.8 161.8 400 255.66 400c92.84 0 173.34-59.38 221.79-135.25a16.14 16.14 0 0 0 0-17.47C428.89 172.28 347.8 112 255.66 112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":256,"cy":256,"r":80,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
    ],
  },
  "file-tray-stacked-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M48 336v96a48.14 48.14 0 0 0 48 48h320a48.14 48.14 0 0 0 48-48v-96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M48 336h144M320 336h144M192 336a64 64 0 0 0 128 0","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M384 32H128c-26 0-43 14-48 40L48 192v96a48.14 48.14 0 0 0 48 48h320a48.14 48.14 0 0 0 48-48v-96L432 72c-5-27-23-40-48-40Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M48 192h144M320 192h144M192 192a64 64 0 0 0 128 0","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "flag": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M80 480a16 16 0 0 1-16-16V68.13a24 24 0 0 1 11.9-20.72C88 40.38 112.38 32 160 32c37.21 0 78.83 14.71 115.55 27.68C305.12 70.13 333.05 80 352 80a183.8 183.8 0 0 0 71-14.5 18 18 0 0 1 25 16.58v219.36a20 20 0 0 1-12 18.31c-8.71 3.81-40.51 16.25-84 16.25-24.14 0-54.38-7.14-86.39-14.71C229.63 312.79 192.43 304 160 304c-36.87 0-55.74 5.58-64 9.11V464a16 16 0 0 1-16 16"},
    ],
  },
  "flag-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M80 464V68.14a8 8 0 0 1 4-6.9C91.81 56.66 112.92 48 160 48c64 0 145 48 192 48a199.5 199.5 0 0 0 77.23-15.77 2 2 0 0 1 2.77 1.85v219.36a4 4 0 0 1-2.39 3.65C421.37 308.7 392.33 320 352 320c-48 0-128-32-192-32s-80 16-80 16","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "flame": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M394.23 197.56a300.4 300.4 0 0 0-53.37-90C301.2 61.65 249.05 32 208 32a16 16 0 0 0-15.48 20c13.87 53-14.88 97.07-45.31 143.72C122 234.36 96 274.27 96 320c0 88.22 71.78 160 160 160s160-71.78 160-160c0-43.3-7.32-84.49-21.77-122.44m-105.9 221.13C278 429.69 265.05 432 256 432s-22-2.31-32.33-13.31S208 390.24 208 368c0-25.14 8.82-44.28 17.34-62.78 4.95-10.74 10-21.67 13-33.37a8 8 0 0 1 12.49-4.51A126.5 126.5 0 0 1 275 292c18.17 24 29 52.42 29 76 0 22.24-5.42 39.77-15.67 50.69"},
    ],
  },
  "flame-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M112 320c0-93 124-165 96-272 66 0 192 96 192 272a144 144 0 0 1-288 0","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M320 368c0 57.71-32 80-64 80s-64-22.29-64-80 40-86 32-128c42 0 96 70.29 96 128","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "flash": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M194.82 496a18.36 18.36 0 0 1-18.1-21.53v-.11L204.83 320H96a16 16 0 0 1-12.44-26.06L302.73 23a18.45 18.45 0 0 1 32.8 13.71c0 .3-.08.59-.13.89L307.19 192H416a16 16 0 0 1 12.44 26.06L209.24 489a18.45 18.45 0 0 1-14.42 7"},
    ],
  },
  "flash-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M315.27 33 96 304h128l-31.51 173.23a2.36 2.36 0 0 0 2.33 2.77h0a2.36 2.36 0 0 0 1.89-.95L416 208H288l31.66-173.25a2.45 2.45 0 0 0-2.44-2.75h0a2.42 2.42 0 0 0-1.95 1","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "flask-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M176 48h160M118 304h276M208 48v93.48a64.1 64.1 0 0 1-9.88 34.18L73.21 373.49C48.4 412.78 76.63 464 123.08 464h265.84c46.45 0 74.68-51.22 49.87-90.51L313.87 175.66a64.1 64.1 0 0 1-9.87-34.18V48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "game-controller": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M483.13 245.38C461.92 149.49 430 98.31 382.65 84.33A107.1 107.1 0 0 0 352 80c-13.71 0-25.65 3.34-38.28 6.88C298.5 91.15 281.21 96 256 96s-42.51-4.84-57.76-9.11C185.6 83.34 173.67 80 160 80a115.7 115.7 0 0 0-31.73 4.32c-47.1 13.92-79 65.08-100.52 161C4.61 348.54 16 413.71 59.69 428.83a56.6 56.6 0 0 0 18.64 3.22c29.93 0 53.93-24.93 70.33-45.34 18.53-23.1 40.22-34.82 107.34-34.82 59.95 0 84.76 8.13 106.19 34.82 13.47 16.78 26.2 28.52 38.9 35.91 16.89 9.82 33.77 12 50.16 6.37 25.82-8.81 40.62-32.1 44-69.24 2.57-28.48-1.39-65.89-12.12-114.37M208 240h-32v32a16 16 0 0 1-32 0v-32h-32a16 16 0 0 1 0-32h32v-32a16 16 0 0 1 32 0v32h32a16 16 0 0 1 0 32m84 4a20 20 0 1 1 20-20 20 20 0 0 1-20 20m44 44a20 20 0 1 1 20-19.95A20 20 0 0 1 336 288m0-88a20 20 0 1 1 20-20 20 20 0 0 1-20 20m44 44a20 20 0 1 1 20-20 20 20 0 0 1-20 20"},
    ],
  },
  "game-controller-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M467.51 248.83c-18.4-83.18-45.69-136.24-89.43-149.17A91.5 91.5 0 0 0 352 96c-26.89 0-48.11 16-96 16s-69.15-16-96-16a99 99 0 0 0-27.2 3.66C89 112.59 61.94 165.7 43.33 248.83c-19 84.91-15.56 152 21.58 164.88 26 9 49.25-9.61 71.27-37 25-31.2 55.79-40.8 119.82-40.8s93.62 9.6 118.66 40.8c22 27.41 46.11 45.79 71.42 37.16 41.02-14.01 40.44-79.13 21.43-165.04Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"circle","cx":292,"cy":224,"r":20},
      {"tag":"path","d":"M336 288a20 20 0 1 1 20-19.95A20 20 0 0 1 336 288"},
      {"tag":"circle","cx":336,"cy":180,"r":20},
      {"tag":"circle","cx":380,"cy":224,"r":20},
      {"tag":"path","d":"M160 176v96M208 224h-96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "git-network-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"circle","cx":128,"cy":96,"r":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":256,"cy":416,"r":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 256v112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":384,"cy":96,"r":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M128 144c0 74.67 68.92 112 128 112M384 144c0 74.67-68.92 112-128 112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "grid-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":48,"y":48,"width":176,"height":176,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":288,"y":48,"width":176,"height":176,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":48,"y":288,"width":176,"height":176,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":288,"y":288,"width":176,"height":176,"rx":20,"ry":20,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "hand-left-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M80 320V144a32 32 0 0 1 32-32h0a32 32 0 0 1 32 32v112M144 256V80a32 32 0 0 1 32-32h0a32 32 0 0 1 32 32v160M272 241V96a32 32 0 0 1 32-32h0a32 32 0 0 1 32 32v224M208 240V48a32 32 0 0 1 32-32h0a32 32 0 0 1 32 32v192","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M80 320c0 117.4 64 176 152 176s123.71-39.6 144-88l52.71-144c6.66-18.05 3.64-34.79-11.87-43.6h0c-15.52-8.82-35.91-4.28-44.31 11.68L336 320","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "headset-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M83 384c-13-33-35-93.37-35-128C48 141.12 149.33 48 256 48s208 93.12 208 208c0 34.63-23 97-35 128","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m108.39 270.13-13.69 8c-30.23 17.7-31.7 72.41-3.38 122.2s75.87 75.81 106.1 58.12l13.69-8a16.16 16.16 0 0 0 5.78-21.87L130 276a15.74 15.74 0 0 0-21.61-5.87ZM403.61 270.13l13.69 8c30.23 17.69 31.74 72.4 3.38 122.19s-75.87 75.81-106.1 58.12l-13.69-8a16.16 16.16 0 0 1-5.78-21.87L382 276a15.74 15.74 0 0 1 21.61-5.87Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
    ],
  },
  "heart": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 448a32 32 0 0 1-18-5.57c-78.59-53.35-112.62-89.93-131.39-112.8-40-48.75-59.15-98.8-58.61-153C48.63 114.52 98.46 64 159.08 64c44.08 0 74.61 24.83 92.39 45.51a6 6 0 0 0 9.06 0C278.31 88.81 308.84 64 352.92 64c60.62 0 110.45 50.52 111.08 112.64.54 54.21-18.63 104.26-58.61 153-18.77 22.87-52.8 59.45-131.39 112.8a32 32 0 0 1-18 5.56"},
    ],
  },
  "heart-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M352.92 80C288 80 256 144 256 144s-32-64-96.92-64c-52.76 0-94.54 44.14-95.08 96.81-1.1 109.33 86.73 187.08 183 252.42a16 16 0 0 0 18 0c96.26-65.34 184.09-143.09 183-252.42-.54-52.67-42.32-96.81-95.08-96.81","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "home": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M261.56 101.28a8 8 0 0 0-11.06 0L66.4 277.15a8 8 0 0 0-2.47 5.79L63.9 448a32 32 0 0 0 32 32H192a16 16 0 0 0 16-16V328a8 8 0 0 1 8-8h80a8 8 0 0 1 8 8v136a16 16 0 0 0 16 16h96.06a32 32 0 0 0 32-32V282.94a8 8 0 0 0-2.47-5.79Z"},
      {"tag":"path","d":"m490.91 244.15-74.8-71.56V64a16 16 0 0 0-16-16h-48a16 16 0 0 0-16 16v32l-57.92-55.38C272.77 35.14 264.71 32 256 32c-8.68 0-16.72 3.14-22.14 8.63l-212.7 203.5c-6.22 6-7 15.87-1.34 22.37A16 16 0 0 0 43 267.56L250.5 69.28a8 8 0 0 1 11.06 0l207.52 198.28a16 16 0 0 0 22.59-.44c6.14-6.36 5.63-16.86-.76-22.97"},
    ],
  },
  "home-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M80 212v236a16 16 0 0 0 16 16h96V328a24 24 0 0 1 24-24h80a24 24 0 0 1 24 24v136h96a16 16 0 0 0 16-16V212","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M480 256 266.89 52c-5-5.28-16.69-5.34-21.78 0L32 256M400 179V64h-48v69","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "hourglass-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M145.61 464h220.78c19.8 0 35.55-16.29 33.42-35.06C386.06 308 304 310 304 256s83.11-51 95.8-172.94c2-18.78-13.61-35.06-33.41-35.06H145.61c-19.8 0-35.37 16.28-33.41 35.06C124.89 205 208 201 208 256s-82.06 52-95.8 172.94c-2.14 18.77 13.61 35.06 33.41 35.06","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M343.3 432H169.13c-15.6 0-20-18-9.06-29.16C186.55 376 240 356.78 240 326V224c0-19.85-38-35-61.51-67.2-3.88-5.31-3.49-12.8 6.37-12.8h142.73c8.41 0 10.23 7.43 6.4 12.75C310.82 189 272 204.05 272 224v102c0 30.53 55.71 47 80.4 76.87 9.95 12.04 6.47 29.13-9.1 29.13"},
    ],
  },
  "key-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M218.1 167.17c0 13 0 25.6 4.1 37.4-43.1 50.6-156.9 184.3-167.5 194.5a20.17 20.17 0 0 0-6.7 15c0 8.5 5.2 16.7 9.6 21.3 6.6 6.9 34.8 33 40 28 15.4-15 18.5-19 24.8-25.2 9.5-9.3-1-28.3 2.3-36s6.8-9.2 12.5-10.4 15.8 2.9 23.7 3c8.3.1 12.8-3.4 19-9.2 5-4.6 8.6-8.9 8.7-15.6.2-9-12.8-20.9-3.1-30.4s23.7 6.2 34 5 22.8-15.5 24.1-21.6-11.7-21.8-9.7-30.7c.7-3 6.8-10 11.4-11s25 6.9 29.6 5.9c5.6-1.2 12.1-7.1 17.4-10.4 15.5 6.7 29.6 9.4 47.7 9.4 68.5 0 124-53.4 124-119.2S408.5 48 340 48s-121.9 53.37-121.9 119.17ZM400 144a32 32 0 1 1-32-32 32 32 0 0 1 32 32Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
    ],
  },
  "language-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M48 112h288M192 64v48M272 448l96-224 96 224M301.5 384h133M281.3 112S257 206 199 277 80 384 80 384","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 336s-35-27-72-75-56-85-56-85","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "laptop-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":48,"y":96,"width":416,"height":304,"rx":32.14,"ry":32.14,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M16 416h480","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "layers-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m434.8 137.65-149.36-68.1c-16.19-7.4-42.69-7.4-58.88 0L77.3 137.65c-17.6 8-17.6 21.09 0 29.09l148 67.5c16.89 7.7 44.69 7.7 61.58 0l148-67.5c17.52-8 17.52-21.1-.08-29.09M160 308.52l-82.7 37.11c-17.6 8-17.6 21.1 0 29.1l148 67.5c16.89 7.69 44.69 7.69 61.58 0l148-67.5c17.6-8 17.6-21.1 0-29.1l-79.94-38.47","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m160 204.48-82.8 37.16c-17.6 8-17.6 21.1 0 29.1l148 67.49c16.89 7.7 44.69 7.7 61.58 0l148-67.49c17.7-8 17.7-21.1.1-29.1L352 204.48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "link-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M208 352h-64a96 96 0 0 1 0-192h64M304 160h64a96 96 0 0 1 0 192h-64M163.29 256h187.42","fill":"none","stroke":"currentColor","strokeWidth":36,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "list": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M160 144h288M160 256h288M160 368h288","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":144,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":256,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":368,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "list-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M160 144h288M160 256h288M160 368h288","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":144,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":256,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":80,"cy":368,"r":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "locate-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 96V56M256 456v-40","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 112a144 144 0 1 0 144 144 144 144 0 0 0-144-144Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M416 256h40M56 256h40","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "lock-closed-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M336 208v-95a80 80 0 0 0-160 0v95","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":96,"y":208,"width":320,"height":272,"rx":48,"ry":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "log-in-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M192 176v-40a40 40 0 0 1 40-40h160a40 40 0 0 1 40 40v240a40 40 0 0 1-40 40H240c-22.09 0-48-17.91-48-40v-40","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m288 336 80-80-80-80M80 256h272","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "log-out-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M304 336v40a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V136a40 40 0 0 1 40-40h152c22.09 0 48 17.91 48 40v40M368 336l80-80-80-80M176 256h256","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "mail-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":48,"y":96,"width":416,"height":320,"rx":40,"ry":40,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m112 160 144 112 144-112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "map-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M313.27 124.64 198.73 51.36a32 32 0 0 0-29.28.35L56.51 127.49A16 16 0 0 0 48 141.63v295.8a16 16 0 0 0 23.49 14.14l97.82-63.79a32 32 0 0 1 29.5-.24l111.86 73a32 32 0 0 0 29.27-.11l115.43-75.94a16 16 0 0 0 8.63-14.2V74.57a16 16 0 0 0-23.49-14.14l-98 63.86a32 32 0 0 1-29.24.35M328 128v336M184 48v336","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "menu": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M88 152h336M88 256h336M88 360h336","fill":"none","stroke":"currentColor","strokeWidth":48,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "moon-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M160 136c0-30.62 4.51-61.61 16-88C99.57 81.27 48 159.32 48 248c0 119.29 96.71 216 216 216 88.68 0 166.73-51.57 200-128-26.39 11.49-57.38 16-88 16-119.29 0-216-96.71-216-216","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "navigate-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 64 64 240.14h200a8 8 0 0 1 8 8V448Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "notifications": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M440.08 341.31c-1.66-2-3.29-4-4.89-5.93-22-26.61-35.31-42.67-35.31-118 0-39-9.33-71-27.72-95-13.56-17.73-31.89-31.18-56.05-41.12a3 3 0 0 1-.82-.67C306.6 51.49 282.82 32 256 32s-50.59 19.49-59.28 48.56a3.1 3.1 0 0 1-.81.65c-56.38 23.21-83.78 67.74-83.78 136.14 0 75.36-13.29 91.42-35.31 118-1.6 1.93-3.23 3.89-4.89 5.93a35.16 35.16 0 0 0-4.65 37.62c6.17 13 19.32 21.07 34.33 21.07H410.5c14.94 0 28-8.06 34.19-21a35.17 35.17 0 0 0-4.61-37.66M256 480a80.06 80.06 0 0 0 70.44-42.13 4 4 0 0 0-3.54-5.87H189.12a4 4 0 0 0-3.55 5.87A80.06 80.06 0 0 0 256 480"},
    ],
  },
  "notifications-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M427.68 351.43C402 320 383.87 304 383.87 217.35 383.87 138 343.35 109.73 310 96c-4.43-1.82-8.6-6-9.95-10.55C294.2 65.54 277.8 48 256 48s-38.21 17.55-44 37.47c-1.35 4.6-5.52 8.71-9.95 10.53-33.39 13.75-73.87 41.92-73.87 121.35C128.13 304 110 320 84.32 351.43 73.68 364.45 83 384 101.61 384h308.88c18.51 0 27.77-19.61 17.19-32.57M320 384v16a64 64 0 0 1-128 0v-16","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "open-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M384 224v184a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V168a40 40 0 0 1 40-40h167.48M336 64h112v112M224 288 440 72","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "options-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M368 128h80M64 128h240M368 384h80M64 384h240M208 256h240M64 256h80","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":336,"cy":128,"r":32,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":176,"cy":256,"r":32,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":336,"cy":384,"r":32,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "pause": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M208 432h-48a16 16 0 0 1-16-16V96a16 16 0 0 1 16-16h48a16 16 0 0 1 16 16v320a16 16 0 0 1-16 16M352 432h-48a16 16 0 0 1-16-16V96a16 16 0 0 1 16-16h48a16 16 0 0 1 16 16v320a16 16 0 0 1-16 16"},
    ],
  },
  "pencil": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M358.62 129.28 86.49 402.08 70 442l39.92-16.49 272.8-272.13zM413.07 74.84l-11.79 11.78 24.1 24.1 11.79-11.79a16.51 16.51 0 0 0 0-23.34l-.75-.75a16.51 16.51 0 0 0-23.35 0","fill":"none","stroke":"currentColor","strokeWidth":44,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "people-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M402 168c-2.93 40.67-33.1 72-66 72s-63.12-31.32-66-72c-3-42.31 26.37-72 66-72s69 30.46 66 72","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M336 304c-65.17 0-127.84 32.37-143.54 95.41-2.08 8.34 3.15 16.59 11.72 16.59h263.65c8.57 0 13.77-8.25 11.72-16.59C463.85 335.36 401.18 304 336 304Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M200 185.94c-2.34 32.48-26.72 58.06-53 58.06s-50.7-25.57-53-58.06C91.61 152.15 115.34 128 147 128s55.39 24.77 53 57.94","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M206 306c-18.05-8.27-37.93-11.45-59-11.45-52 0-102.1 25.85-114.65 76.2-1.65 6.66 2.53 13.25 9.37 13.25H154","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "person-add-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M376 144c-3.92 52.87-44 96-88 96s-84.15-43.12-88-96c-4-55 35-96 88-96s92 42 88 96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M288 304c-87 0-175.3 48-191.64 138.6-2 10.92 4.21 21.4 15.65 21.4H464c11.44 0 17.62-10.48 15.65-21.4C463.3 352 375 304 288 304Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M88 176v112M144 232H32","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "person-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M258.9 48C141.92 46.42 46.42 141.92 48 258.9c1.56 112.19 92.91 203.54 205.1 205.1 117 1.6 212.48-93.9 210.88-210.88C462.44 140.91 371.09 49.56 258.9 48m126.42 327.25a4 4 0 0 1-6.14-.32 124.3 124.3 0 0 0-32.35-29.59C321.37 329 289.11 320 256 320s-65.37 9-90.83 25.34a124.2 124.2 0 0 0-32.35 29.58 4 4 0 0 1-6.14.32A175.32 175.32 0 0 1 80 259c-1.63-97.31 78.22-178.76 175.57-179S432 158.81 432 256a175.32 175.32 0 0 1-46.68 119.25"},
      {"tag":"path","d":"M256 144c-19.72 0-37.55 7.39-50.22 20.82s-19 32-17.57 51.93C191.11 256 221.52 288 256 288s64.83-32 67.79-71.24c1.48-19.74-4.8-38.14-17.68-51.82C293.39 151.44 275.59 144 256 144"},
    ],
  },
  "person-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M344 144c-3.92 52.87-44 96-88 96s-84.15-43.12-88-96c-4-55 35-96 88-96s92 42 88 96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 304c-87 0-175.3 48-191.64 138.6C62.39 453.52 68.57 464 80 464h352c11.44 0 17.62-10.48 15.65-21.4C431.3 352 343 304 256 304Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
    ],
  },
  "phone-portrait-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":128,"y":16,"width":256,"height":480,"rx":48,"ry":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M176 16h24a8 8 0 0 1 8 8h0a16 16 0 0 0 16 16h64a16 16 0 0 0 16-16h0a8 8 0 0 1 8-8h24","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "play": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M133 440a35.37 35.37 0 0 1-17.5-4.67c-12-6.8-19.46-20-19.46-34.33V111c0-14.37 7.46-27.53 19.46-34.33a35.13 35.13 0 0 1 35.77.45l247.85 148.36a36 36 0 0 1 0 61l-247.89 148.4A35.5 35.5 0 0 1 133 440"},
    ],
  },
  "play-circle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 48C141.31 48 48 141.31 48 256s93.31 208 208 208 208-93.31 208-208S370.69 48 256 48m74.77 217.3-114.45 69.14a10.78 10.78 0 0 1-16.32-9.31V186.87a10.78 10.78 0 0 1 16.32-9.31l114.45 69.14a10.89 10.89 0 0 1 0 18.6"},
    ],
  },
  "play-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"m216.32 334.44 114.45-69.14a10.89 10.89 0 0 0 0-18.6l-114.45-69.14a10.78 10.78 0 0 0-16.32 9.31v138.26a10.78 10.78 0 0 0 16.32 9.31"},
    ],
  },
  "play-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M112 111v290c0 17.44 17 28.52 31 20.16l247.9-148.37c12.12-7.25 12.12-26.33 0-33.58L143 90.84c-14-8.36-31 2.72-31 20.16Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
    ],
  },
  "pulse": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M432 272a48.09 48.09 0 0 0-45.25 32h-39.22l-28.35-85.06a16 16 0 0 0-30.56.66l-44.51 155.76-52.33-314a16 16 0 0 0-31.3-1.25L99.51 304H48a16 16 0 0 0 0 32h64a16 16 0 0 0 15.52-12.12l45.34-181.37 51.36 308.12A16 16 0 0 0 239.1 464h.91a16 16 0 0 0 15.37-11.6l49.8-174.28 15.64 46.94A16 16 0 0 0 336 336h50.75A48 48 0 1 0 432 272"},
    ],
  },
  "pulse-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M48 320h64l64-256 64 384 64-224 32 96h64","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"circle","cx":432,"cy":320,"r":32,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "radio-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"circle","cx":256,"cy":256.02,"r":32},
      {"tag":"path","d":"M184.25 192.25a96 96 0 0 0 0 127.52M327.77 319.77a96 96 0 0 0 0-127.52M133.28 141.28a168 168 0 0 0 0 229.44M378.72 370.72a168 168 0 0 0 0-229.44","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M435 416a240.34 240.34 0 0 0 0-320M77 96a240.34 240.34 0 0 0 0 320","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "refresh": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M320 146s24.36-12-64-12a160 160 0 1 0 160 160","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"path","d":"m256 58 80 80-80 80","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "refresh-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M320 146s24.36-12-64-12a160 160 0 1 0 160 160","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"path","d":"m256 58 80 80-80 80","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "repeat-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m320 120 48 48-48 48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M352 168H144a80.24 80.24 0 0 0-80 80v16M192 392l-48-48 48-48","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M160 344h208a80.24 80.24 0 0 0 80-80v-16","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "save-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M380.93 57.37A32 32 0 0 0 358.3 48H94.22A46.21 46.21 0 0 0 48 94.22v323.56A46.21 46.21 0 0 0 94.22 464h323.56A46.36 46.36 0 0 0 464 417.78V153.7a32 32 0 0 0-9.37-22.63ZM256 416a64 64 0 1 1 64-64 63.92 63.92 0 0 1-64 64m48-224H112a16 16 0 0 1-16-16v-64a16 16 0 0 1 16-16h192a16 16 0 0 1 16 16v64a16 16 0 0 1-16 16","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "scan-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M336 448h56a56 56 0 0 0 56-56v-56M448 176v-56a56 56 0 0 0-56-56h-56M176 448h-56a56 56 0 0 1-56-56v-56M64 176v-56a56 56 0 0 1 56-56h56","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "school-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M32 192 256 64l224 128-224 128z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M112 240v128l144 80 144-80V240M480 368V192M256 320v128","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "search-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M221.09 64a157.09 157.09 0 1 0 157.09 157.09A157.1 157.1 0 0 0 221.09 64Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M338.29 338.29 448 448","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "send": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m476.59 227.05-.16-.07L49.35 49.84A23.56 23.56 0 0 0 27.14 52 24.65 24.65 0 0 0 16 72.59v113.29a24 24 0 0 0 19.52 23.57l232.93 43.07a4 4 0 0 1 0 7.86L35.53 303.45A24 24 0 0 0 16 327v113.31A23.57 23.57 0 0 0 26.59 460a23.94 23.94 0 0 0 13.22 4 24.55 24.55 0 0 0 9.52-1.93L476.4 285.94l.19-.09a32 32 0 0 0 0-58.8"},
    ],
  },
  "send-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M470.3 271.15 43.16 447.31a7.83 7.83 0 0 1-11.16-7V327a8 8 0 0 1 6.51-7.86l247.62-47c17.36-3.29 17.36-28.15 0-31.44l-247.63-47a8 8 0 0 1-6.5-7.85V72.59c0-5.74 5.88-10.26 11.16-8L470.3 241.76a16 16 0 0 1 0 29.39","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "settings": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"circle","cx":256,"cy":256,"r":48},
      {"tag":"path","d":"m470.39 300-.47-.38-31.56-24.75a16.11 16.11 0 0 1-6.1-13.33v-11.56a16 16 0 0 1 6.11-13.22L469.92 212l.47-.38a26.68 26.68 0 0 0 5.9-34.06l-42.71-73.9a1.6 1.6 0 0 1-.13-.22A26.86 26.86 0 0 0 401 92.14l-.35.13-37.1 14.93a15.94 15.94 0 0 1-14.47-1.29q-4.92-3.1-10-5.86a15.94 15.94 0 0 1-8.19-11.82l-5.59-39.59-.12-.72A27.22 27.22 0 0 0 298.76 26h-85.52a26.92 26.92 0 0 0-26.45 22.39l-.09.56-5.57 39.67a16 16 0 0 1-8.13 11.82 175 175 0 0 0-10 5.82 15.92 15.92 0 0 1-14.43 1.27l-37.13-15-.35-.14a26.87 26.87 0 0 0-32.48 11.34l-.13.22-42.77 73.95a26.71 26.71 0 0 0 5.9 34.1l.47.38 31.56 24.75a16.11 16.11 0 0 1 6.1 13.33v11.56a16 16 0 0 1-6.11 13.22L42.08 300l-.47.38a26.68 26.68 0 0 0-5.9 34.06l42.71 73.9a1.6 1.6 0 0 1 .13.22 26.86 26.86 0 0 0 32.45 11.3l.35-.13 37.07-14.93a15.94 15.94 0 0 1 14.47 1.29q4.92 3.11 10 5.86a15.94 15.94 0 0 1 8.19 11.82l5.56 39.59.12.72A27.22 27.22 0 0 0 213.24 486h85.52a26.92 26.92 0 0 0 26.45-22.39l.09-.56 5.57-39.67a16 16 0 0 1 8.18-11.82c3.42-1.84 6.76-3.79 10-5.82a15.92 15.92 0 0 1 14.43-1.27l37.13 14.95.35.14a26.85 26.85 0 0 0 32.48-11.34 3 3 0 0 1 .13-.22l42.71-73.89a26.7 26.7 0 0 0-5.89-34.11m-134.48-40.24a80 80 0 1 1-83.66-83.67 80.21 80.21 0 0 1 83.66 83.67"},
    ],
  },
  "settings-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M262.29 192.31a64 64 0 1 0 57.4 57.4 64.13 64.13 0 0 0-57.4-57.4M416.39 256a154 154 0 0 1-1.53 20.79l45.21 35.46a10.81 10.81 0 0 1 2.45 13.75l-42.77 74a10.81 10.81 0 0 1-13.14 4.59l-44.9-18.08a16.11 16.11 0 0 0-15.17 1.75A164.5 164.5 0 0 1 325 400.8a15.94 15.94 0 0 0-8.82 12.14l-6.73 47.89a11.08 11.08 0 0 1-10.68 9.17h-85.54a11.11 11.11 0 0 1-10.69-8.87l-6.72-47.82a16.07 16.07 0 0 0-9-12.22 155 155 0 0 1-21.46-12.57 16 16 0 0 0-15.11-1.71l-44.89 18.07a10.81 10.81 0 0 1-13.14-4.58l-42.77-74a10.8 10.8 0 0 1 2.45-13.75l38.21-30a16.05 16.05 0 0 0 6-14.08c-.36-4.17-.58-8.33-.58-12.5s.21-8.27.58-12.35a16 16 0 0 0-6.07-13.94l-38.19-30A10.81 10.81 0 0 1 49.48 186l42.77-74a10.81 10.81 0 0 1 13.14-4.59l44.9 18.08a16.11 16.11 0 0 0 15.17-1.75A164.5 164.5 0 0 1 187 111.2a15.94 15.94 0 0 0 8.82-12.14l6.73-47.89A11.08 11.08 0 0 1 213.23 42h85.54a11.11 11.11 0 0 1 10.69 8.87l6.72 47.82a16.07 16.07 0 0 0 9 12.22 155 155 0 0 1 21.46 12.57 16 16 0 0 0 15.11 1.71l44.89-18.07a10.81 10.81 0 0 1 13.14 4.58l42.77 74a10.8 10.8 0 0 1-2.45 13.75l-38.21 30a16.05 16.05 0 0 0-6.05 14.08c.33 4.14.55 8.3.55 12.47","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "shield-checkmark": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M479.07 111.36a16 16 0 0 0-13.15-14.74c-86.5-15.52-122.61-26.74-203.33-63.2a16 16 0 0 0-13.18 0C168.69 69.88 132.58 81.1 46.08 96.62a16 16 0 0 0-13.15 14.74c-3.85 61.11 4.36 118.05 24.43 169.24A349.5 349.5 0 0 0 129 393.11c53.47 56.73 110.24 81.37 121.07 85.73a16 16 0 0 0 12 0c10.83-4.36 67.6-29 121.07-85.73a349.5 349.5 0 0 0 71.5-112.51c20.07-51.19 28.28-108.13 24.43-169.24m-131 75.11-110.8 128a16 16 0 0 1-11.41 5.53h-.66a16 16 0 0 1-11.2-4.57l-49.2-48.2a16 16 0 1 1 22.4-22.86l37 36.29 99.7-115.13a16 16 0 0 1 24.2 20.94Z"},
    ],
  },
  "shield-checkmark-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M336 176 225.2 304 176 255.8","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M463.1 112.37C373.68 96.33 336.71 84.45 256 48c-80.71 36.45-117.68 48.33-207.1 64.37C32.7 369.13 240.58 457.79 256 464c15.42-6.21 223.3-94.87 207.1-351.63","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "shield-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M463.1 112.37C373.68 96.33 336.71 84.45 256 48c-80.71 36.45-117.68 48.33-207.1 64.37C32.7 369.13 240.58 457.79 256 464c15.42-6.21 223.3-94.87 207.1-351.63","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "shuffle": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m400 304 48 48-48 48M400 112l48 48-48 48M64 352h85.19a80 80 0 0 0 66.56-35.62L256 256","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M64 160h85.19a80 80 0 0 1 66.56 35.62l80.5 120.76A80 80 0 0 0 362.81 352H416M416 160h-53.19a80 80 0 0 0-66.56 35.62L288 208","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "sparkles": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M208 512a24.84 24.84 0 0 1-23.34-16l-39.84-103.6a16.06 16.06 0 0 0-9.19-9.19L32 343.34a25 25 0 0 1 0-46.68l103.6-39.84a16.06 16.06 0 0 0 9.19-9.19L184.66 144a25 25 0 0 1 46.68 0l39.84 103.6a16.06 16.06 0 0 0 9.19 9.19l103 39.63a25.49 25.49 0 0 1 16.63 24.1 24.82 24.82 0 0 1-16 22.82l-103.6 39.84a16.06 16.06 0 0 0-9.19 9.19L231.34 496A24.84 24.84 0 0 1 208 512M88 176a14.67 14.67 0 0 1-13.69-9.4l-16.86-43.84a7.28 7.28 0 0 0-4.21-4.21L9.4 101.69a14.67 14.67 0 0 1 0-27.38l43.84-16.86a7.3 7.3 0 0 0 4.21-4.21L74.16 9.79A15 15 0 0 1 86.23.11a14.67 14.67 0 0 1 15.46 9.29l16.86 43.84a7.3 7.3 0 0 0 4.21 4.21l43.84 16.86a14.67 14.67 0 0 1 0 27.38l-43.84 16.86a7.28 7.28 0 0 0-4.21 4.21l-16.86 43.84A14.67 14.67 0 0 1 88 176M400 256a16 16 0 0 1-14.93-10.26l-22.84-59.37a8 8 0 0 0-4.6-4.6l-59.37-22.84a16 16 0 0 1 0-29.86l59.37-22.84a8 8 0 0 0 4.6-4.6l22.67-58.95a16.45 16.45 0 0 1 13.17-10.57 16 16 0 0 1 16.86 10.15l22.84 59.37a8 8 0 0 0 4.6 4.6l59.37 22.84a16 16 0 0 1 0 29.86l-59.37 22.84a8 8 0 0 0-4.6 4.6l-22.84 59.37A16 16 0 0 1 400 256"},
    ],
  },
  "sparkles-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M259.92 262.91 216.4 149.77a9 9 0 0 0-16.8 0l-43.52 113.14a9 9 0 0 1-5.17 5.17L37.77 311.6a9 9 0 0 0 0 16.8l113.14 43.52a9 9 0 0 1 5.17 5.17l43.52 113.14a9 9 0 0 0 16.8 0l43.52-113.14a9 9 0 0 1 5.17-5.17l113.14-43.52a9 9 0 0 0 0-16.8l-113.14-43.52a9 9 0 0 1-5.17-5.17M108 68 88 16 68 68 16 88l52 20 20 52 20-52 52-20zM426.67 117.33 400 48l-26.67 69.33L304 144l69.33 26.67L400 240l26.67-69.33L496 144z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "square-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M416 448H96a32.09 32.09 0 0 1-32-32V96a32.09 32.09 0 0 1 32-32h320a32.09 32.09 0 0 1 32 32v320a32.09 32.09 0 0 1-32 32","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "star": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M394 480a16 16 0 0 1-9.39-3L256 383.76 127.39 477a16 16 0 0 1-24.55-18.08L153 310.35 23 221.2a16 16 0 0 1 9-29.2h160.38l48.4-148.95a16 16 0 0 1 30.44 0l48.4 149H480a16 16 0 0 1 9.05 29.2L359 310.35l50.13 148.53A16 16 0 0 1 394 480"},
    ],
  },
  "star-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M480 208H308L256 48l-52 160H32l140 96-54 160 138-100 138 100-54-160Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
    ],
  },
  "stats-chart-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":64,"y":320,"width":48,"height":160,"rx":8,"ry":8,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":288,"y":224,"width":48,"height":256,"rx":8,"ry":8,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":400,"y":112,"width":48,"height":368,"rx":8,"ry":8,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":176,"y":32,"width":48,"height":448,"rx":8,"ry":8,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "stop-circle-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M310.4 336H201.6a25.62 25.62 0 0 1-25.6-25.6V201.6a25.62 25.62 0 0 1 25.6-25.6h108.8a25.62 25.62 0 0 1 25.6 25.6v108.8a25.62 25.62 0 0 1-25.6 25.6"},
    ],
  },
  "sunny-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 48v48M256 416v48M403.08 108.92l-33.94 33.94M142.86 369.14l-33.94 33.94M464 256h-48M96 256H48M403.08 403.08l-33.94-33.94M142.86 142.86l-33.94-33.94","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"circle","cx":256,"cy":256,"r":80,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
    ],
  },
  "swap-horizontal-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m304 48 112 112-112 112M398.87 160H96M208 464 96 352l112-112M114 352h302","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "swap-vertical": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M464 208 352 96 240 208M352 113.13V416M48 304l112 112 112-112M160 398V96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "swap-vertical-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M464 208 352 96 240 208M352 113.13V416M48 304l112 112 112-112M160 398V96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "sync-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M434.67 285.59v-29.8c0-98.73-80.24-178.79-179.2-178.79a179 179 0 0 0-140.14 67.36m-38.53 82v29.8C76.8 355 157 435 256 435a180.45 180.45 0 0 0 140-66.92","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m32 256 44-44 46 44M480 256l-44 44-46-44","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "terminal": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M432 32H80a64.07 64.07 0 0 0-64 64v320a64.07 64.07 0 0 0 64 64h352a64.07 64.07 0 0 0 64-64V96a64.07 64.07 0 0 0-64-64M96 256a16 16 0 0 1-10-28.49L150.39 176 86 124.49a16 16 0 1 1 20-25l80 64a16 16 0 0 1 0 25l-80 64A16 16 0 0 1 96 256m160 0h-64a16 16 0 0 1 0-32h64a16 16 0 0 1 0 32"},
    ],
  },
  "terminal-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":32,"y":48,"width":448,"height":416,"rx":48,"ry":48,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"m96 112 80 64-80 64M192 240h64","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "time-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M256 64C150 64 64 150 64 256s86 192 192 192 192-86 192-192S362 64 256 64Z","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeMiterlimit":10},
      {"tag":"path","d":"M256 128v144h96","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "timer-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M112.91 128A191.85 191.85 0 0 0 64 254c-1.18 106.35 85.65 193.8 192 194 106.2.2 192-85.83 192-192 0-104.54-83.55-189.61-187.5-192a4.36 4.36 0 0 0-4.5 4.37V152","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m233.38 278.63-79-113a8.13 8.13 0 0 1 11.32-11.32l113 79a32.5 32.5 0 0 1-37.25 53.26 33.2 33.2 0 0 1-8.07-7.94"},
    ],
  },
  "trash-bin-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m432 144-28.67 275.74A32 32 0 0 1 371.55 448H140.46a32 32 0 0 1-31.78-28.26L80 144","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"rect","x":32,"y":64,"width":448,"height":80,"rx":16,"ry":16,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M312 240 200 352M312 352 200 240","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "trash-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"m112 112 20 320c.95 18.49 14.4 32 32 32h184c17.67 0 30.87-13.51 32-32l20-320","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M80 112h352","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeMiterlimit":10},
      {"tag":"path","d":"M192 112V72h0a23.93 23.93 0 0 1 24-24h80a23.93 23.93 0 0 1 24 24h0v40M256 176v224M184 176l8 224M328 176l-8 224","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "volume-medium-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M157.65 192H88a8 8 0 0 0-8 8v112a8 8 0 0 0 8 8h69.65a16 16 0 0 1 10.14 3.63l91.47 75a8 8 0 0 0 12.74-6.46V119.83a8 8 0 0 0-12.74-6.44l-91.47 75a16 16 0 0 1-10.14 3.61M352 320c9.74-19.41 16-40.81 16-64 0-23.51-6-44.4-16-64M400 368c19.48-34 32-64 32-112s-12-77.7-32-112","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
    ],
  },
  "warning-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"path","d":"M85.57 446.25h340.86a32 32 0 0 0 28.17-47.17L284.18 82.58c-12.09-22.44-44.27-22.44-56.36 0L57.4 399.08a32 32 0 0 0 28.17 47.17","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"m250.26 195.39 5.74 122 5.73-121.95a5.74 5.74 0 0 0-5.79-6h0a5.74 5.74 0 0 0-5.68 5.95","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinecap":"round","strokeLinejoin":"round"},
      {"tag":"path","d":"M256 397.25a20 20 0 1 1 20-20 20 20 0 0 1-20 20"},
    ],
  },
  "watch-outline": {
    viewBox: "0 0 512 512",
    primitives: [
      {"tag":"rect","x":112,"y":112,"width":288,"height":288,"rx":64,"ry":64,"fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
      {"tag":"path","d":"M176 112V40a8 8 0 0 1 8-8h144a8 8 0 0 1 8 8v72M336 400v72a8 8 0 0 1-8 8H184a8 8 0 0 1-8-8v-72","fill":"none","stroke":"currentColor","strokeWidth":32,"strokeLinejoin":"round"},
    ],
  },
} as const satisfies Record<string, IconVectorSpec>;

export type AppIconName = keyof typeof ICON_PATHS;

export const ICON_NAMES = Object.keys(ICON_PATHS) as readonly AppIconName[];
