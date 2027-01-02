#!/usr/bin/env node
// Dev-only generator: extracts exact lossless SVG vector geometry from official
// MIT-licensed Ionicons for every icon referenced across apps/mobile, outputting
// a zero-runtime-dependency TypeScript registry at
// apps/mobile/src/components/icons/iconPaths.ts.
//
// Downloads the Ionicons tarball into an ephemeral /tmp directory and deletes it
// in `finally` — never modifies package.json or package-lock.json.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const IONICONS_VERSION = '8.1.1';
const IONICONS_TARBALL_URL = `https://registry.npmjs.org/ionicons/-/ionicons-${IONICONS_VERSION}.tgz`;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const MOBILE_ROOT = path.join(REPO_ROOT, 'apps/mobile');
const OUTPUT_PATH = path.join(MOBILE_ROOT, 'src/components/icons/iconPaths.ts');

const SUPPORTED_TAGS = new Set([
  'path',
  'circle',
  'ellipse',
  'rect',
  'line',
  'polyline',
  'polygon',
]);

const VALID_LINECAP = new Set(['butt', 'round', 'square']);
const VALID_LINEJOIN = new Set(['miter', 'round', 'bevel']);

function parseArgs(argv) {
  let sourceDir = null;
  const extraIcons = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--source-dir' && argv[i + 1]) {
      sourceDir = path.resolve(argv[++i]);
    } else if (argv[i] === '--add' && argv[i + 1]) {
      for (const item of argv[++i].split(',')) {
        const trimmed = item.trim();
        if (trimmed) extraIcons.push(trimmed);
      }
    }
  }
  return { sourceDir, extraIcons };
}

async function fetchIoniconsSvgs(destDir) {
  const res = await fetch(IONICONS_TARBALL_URL);
  if (!res.ok) {
    throw new Error(`Failed to download Ionicons ${IONICONS_VERSION}: HTTP ${res.status}`);
  }
  const tgzPath = path.join(destDir, `ionicons-${IONICONS_VERSION}.tgz`);
  const bytes = Buffer.from(await res.arrayBuffer());
  writeFileSync(tgzPath, bytes);
  execFileSync('tar', ['-xzf', tgzPath, '-C', destDir], { stdio: 'pipe' });
  const svgDir = path.join(destDir, 'package/dist/svg');
  if (!existsSync(svgDir)) {
    throw new Error(`Expected SVG directory not found in tarball: ${svgDir}`);
  }
  return svgDir;
}

function collectValidSvgNames(svgDir) {
  const names = new Set();
  for (const file of readdirSync(svgDir)) {
    if (file.endsWith('.svg')) {
      names.add(file.slice(0, -4));
    }
  }
  return names;
}

function isIconUnionType(type, validNames) {
  if (!type) return false;
  if (type.aliasSymbol?.name === 'AppIconName') return true;
  if (!type.isUnion()) return false;
  const literals = type.types.filter((t) => t.isStringLiteral());
  if (literals.length < 50) return false;
  return literals.slice(0, 25).every((t) => validNames.has(t.value));
}

function extractLiteralsFromType(type, validNames, out) {
  if (!type) return;
  if (type.isStringLiteral()) {
    if (validNames.has(type.value)) out.add(type.value);
    return;
  }
  if (type.isUnion()) {
    // Skip wide glyph unions; their concrete literal sources are picked up at call/definition sites.
    if (type.types.length > 200 || type.aliasSymbol?.name === 'AppIconName') return;
    for (const part of type.types) {
      extractLiteralsFromType(part, validNames, out);
    }
  }
}

function extractLiteralsFromAst(node, validNames, out) {
  if (ts.isStringLiteralLike(node)) {
    if (validNames.has(node.text)) out.add(node.text);
    return;
  }
  if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isSatisfiesExpression(node)) {
    extractLiteralsFromAst(node.expression, validNames, out);
    return;
  }
  if (ts.isConditionalExpression(node)) {
    extractLiteralsFromAst(node.whenTrue, validNames, out);
    extractLiteralsFromAst(node.whenFalse, validNames, out);
    return;
  }
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      extractLiteralsFromAst(node.left, validNames, out);
      extractLiteralsFromAst(node.right, validNames, out);
    } else if (op === ts.SyntaxKind.AmpersandAmpersandToken) {
      extractLiteralsFromAst(node.right, validNames, out);
    }
  }
}

function discoverUsedIconNames(validNames) {
  const tsConfigPath = path.join(MOBILE_ROOT, 'tsconfig.json');
  const configFile = ts.readConfigFile(tsConfigPath, ts.sys.readFile);
  if (configFile.error) {
    throw new Error(`Failed to read ${tsConfigPath}`);
  }
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, MOBILE_ROOT);
  const program = ts.createProgram(parsed.fileNames, { ...parsed.options, noEmit: true });
  const checker = program.getTypeChecker();

  const used = new Set();

  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile || sf.fileName.includes('node_modules')) continue;
    const rel = path.relative(REPO_ROOT, sf.fileName).replaceAll('\\', '/');
    if (!rel.startsWith('apps/mobile/app/') && !rel.startsWith('apps/mobile/src/')) continue;
    if (rel.startsWith('apps/mobile/src/components/icons/')) continue;
    if (/\.test\.tsx?$/.test(rel)) continue;

    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf);
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
          const attrName = attr.name.getText(sf);
          const expr = ts.isStringLiteral(attr.initializer)
            ? attr.initializer
            : ts.isJsxExpression(attr.initializer)
              ? attr.initializer.expression
              : null;
          if (!expr) continue;

          const ctxType = checker.getContextualType(expr);
          const isDirectIconTag = (tag === 'Ionicons' || tag === 'AppIcon') && attrName === 'name';
          if (isDirectIconTag || isIconUnionType(ctxType, validNames)) {
            extractLiteralsFromType(checker.getTypeAtLocation(expr), validNames, used);
            extractLiteralsFromAst(expr, validNames, used);
          }
        }
      }

      if (ts.isStringLiteralLike(node) && validNames.has(node.text)) {
        const ctxType = checker.getContextualType(node);
        if (isIconUnionType(ctxType, validNames)) {
          used.add(node.text);
        }
      }

      ts.forEachChild(node, visit);
    }

    visit(sf);
  }

  return [...used].sort();
}

function parseNumber(raw, context) {
  const cleaned = raw.trim().replace(/px$/i, '');
  const value = Number(cleaned);
  if (!Number.isFinite(value)) {
    throw new Error(`Invalid numeric attribute "${raw}" in ${context}`);
  }
  return value;
}

function parseSvgFile(name, svgText) {
  const viewBoxMatch = svgText.match(/\bviewBox="([^"]+)"/);
  if (!viewBoxMatch) {
    throw new Error(`Missing viewBox in ${name}.svg`);
  }
  const viewBox = viewBoxMatch[1].trim();

  const inner = svgText
    .replace(/^\s*<\?xml[^>]*\?>\s*/i, '')
    .replace(/^\s*<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .trim();

  const primitives = [];
  const tagRegex = /<(\/?[a-zA-Z0-9:_-]+)([^>]*?)(\/?)>/g;
  let match;
  let consumedLength = 0;

  while ((match = tagRegex.exec(inner)) !== null) {
    const [, tag, rawAttrs, selfClosing] = match;
    consumedLength += match[0].length;
    if (tag.startsWith('/') || !selfClosing) {
      throw new Error(`Unsupported non-self-closing <${tag}> in ${name}.svg`);
    }
    if (!SUPPORTED_TAGS.has(tag)) {
      throw new Error(`Unsupported SVG element <${tag}> in ${name}.svg`);
    }

    const attrs = new Map();
    for (const attrMatch of rawAttrs.matchAll(/([a-zA-Z0-9:_-]+)="([^"]*)"/g)) {
      attrs.set(attrMatch[1], attrMatch[2]);
    }

    for (const key of attrs.keys()) {
      if (['style', 'transform', 'class', 'clip-path', 'mask', 'opacity'].includes(key)) {
        throw new Error(`Unsupported attribute "${key}" on <${tag}> in ${name}.svg`);
      }
    }

    const primitive = { tag };
    const ctx = `${name}.svg <${tag}>`;

    if (tag === 'path') {
      const d = attrs.get('d')?.trim();
      if (!d) throw new Error(`Missing path "d" in ${ctx}`);
      primitive.d = d;
    } else if (tag === 'circle') {
      primitive.cx = parseNumber(attrs.get('cx') ?? '0', ctx);
      primitive.cy = parseNumber(attrs.get('cy') ?? '0', ctx);
      primitive.r = parseNumber(attrs.get('r') ?? '', ctx);
    } else if (tag === 'ellipse') {
      primitive.cx = parseNumber(attrs.get('cx') ?? '0', ctx);
      primitive.cy = parseNumber(attrs.get('cy') ?? '0', ctx);
      primitive.rx = parseNumber(attrs.get('rx') ?? '', ctx);
      primitive.ry = parseNumber(attrs.get('ry') ?? '', ctx);
    } else if (tag === 'rect') {
      primitive.x = parseNumber(attrs.get('x') ?? '0', ctx);
      primitive.y = parseNumber(attrs.get('y') ?? '0', ctx);
      primitive.width = parseNumber(attrs.get('width') ?? '', ctx);
      primitive.height = parseNumber(attrs.get('height') ?? '', ctx);
      if (attrs.has('rx')) primitive.rx = parseNumber(attrs.get('rx'), ctx);
      if (attrs.has('ry')) primitive.ry = parseNumber(attrs.get('ry'), ctx);
    } else if (tag === 'line') {
      primitive.x1 = parseNumber(attrs.get('x1') ?? '0', ctx);
      primitive.y1 = parseNumber(attrs.get('y1') ?? '0', ctx);
      primitive.x2 = parseNumber(attrs.get('x2') ?? '0', ctx);
      primitive.y2 = parseNumber(attrs.get('y2') ?? '0', ctx);
    } else if (tag === 'polyline' || tag === 'polygon') {
      const points = attrs.get('points')?.trim();
      if (!points) throw new Error(`Missing "${tag}" points in ${ctx}`);
      primitive.points = points;
    }

    const fill = attrs.get('fill');
    if (fill !== undefined) {
      if (fill === 'none') {
        primitive.fill = 'none';
      } else if (fill === 'currentColor') {
        // Default SVG fill resolves to icon color; omit for compact output.
      } else {
        throw new Error(`Unsupported fill="${fill}" in ${ctx}`);
      }
    }

    const stroke = attrs.get('stroke');
    if (stroke !== undefined) {
      if (stroke === 'currentColor') {
        primitive.stroke = 'currentColor';
      } else if (stroke !== 'none') {
        throw new Error(`Unsupported stroke="${stroke}" in ${ctx}`);
      }
    }

    if (attrs.has('stroke-width')) {
      primitive.strokeWidth = parseNumber(attrs.get('stroke-width'), ctx);
    }
    if (attrs.has('stroke-linecap')) {
      const cap = attrs.get('stroke-linecap');
      if (!VALID_LINECAP.has(cap)) throw new Error(`Unsupported stroke-linecap="${cap}" in ${ctx}`);
      primitive.strokeLinecap = cap;
    }
    if (attrs.has('stroke-linejoin')) {
      const join = attrs.get('stroke-linejoin');
      if (!VALID_LINEJOIN.has(join)) {
        throw new Error(`Unsupported stroke-linejoin="${join}" in ${ctx}`);
      }
      primitive.strokeLinejoin = join;
    }
    if (attrs.has('stroke-miterlimit')) {
      primitive.strokeMiterlimit = parseNumber(attrs.get('stroke-miterlimit'), ctx);
    }

    primitives.push(primitive);
  }

  if (primitives.length === 0) {
    throw new Error(`No vector primitives parsed from ${name}.svg`);
  }
  if (inner.replace(/\s+/g, '').length !== inner.match(tagRegex).join('').replace(/\s+/g, '').length) {
    throw new Error(`Unexpected unparsed content in ${name}.svg (consumed ${consumedLength})`);
  }

  return { viewBox, primitives };
}

function formatTsOutput(entries) {
  const lines = [
    `// Auto-generated from MIT-licensed Ionicons v${IONICONS_VERSION} by scripts/generate-svg-icons.mjs.`,
    '// Zero runtime dependencies. Re-run `node scripts/generate-svg-icons.mjs` when adding new icons.',
    '',
    "export type SvgPaint = 'currentColor' | 'none';",
    "export type SvgLineCap = 'butt' | 'round' | 'square';",
    "export type SvgLineJoin = 'miter' | 'round' | 'bevel';",
    '',
    'export interface SvgStrokeProps {',
    "  /** Defaults to 'currentColor' when omitted, matching standard SVG fill semantics. */",
    '  readonly fill?: SvgPaint;',
    "  /** Defaults to 'none' when omitted, matching standard SVG stroke semantics. */",
    '  readonly stroke?: SvgPaint;',
    '  readonly strokeWidth?: number;',
    '  readonly strokeLinecap?: SvgLineCap;',
    '  readonly strokeLinejoin?: SvgLineJoin;',
    '  readonly strokeMiterlimit?: number;',
    '}',
    '',
    'export type IconPrimitive =',
    "  | ({ readonly tag: 'path'; readonly d: string } & SvgStrokeProps)",
    "  | ({ readonly tag: 'circle'; readonly cx: number; readonly cy: number; readonly r: number } & SvgStrokeProps)",
    '  | ({',
    "      readonly tag: 'ellipse';",
    '      readonly cx: number;',
    '      readonly cy: number;',
    '      readonly rx: number;',
    '      readonly ry: number;',
    '    } & SvgStrokeProps)',
    '  | ({',
    "      readonly tag: 'rect';",
    '      readonly x: number;',
    '      readonly y: number;',
    '      readonly width: number;',
    '      readonly height: number;',
    '      readonly rx?: number;',
    '      readonly ry?: number;',
    '    } & SvgStrokeProps)',
    '  | ({',
    "      readonly tag: 'line';",
    '      readonly x1: number;',
    '      readonly y1: number;',
    '      readonly x2: number;',
    '      readonly y2: number;',
    '    } & SvgStrokeProps)',
    "  | ({ readonly tag: 'polyline'; readonly points: string } & SvgStrokeProps)",
    "  | ({ readonly tag: 'polygon'; readonly points: string } & SvgStrokeProps);",
    '',
    'export interface IconVectorSpec {',
    '  readonly viewBox: string;',
    '  readonly primitives: readonly IconPrimitive[];',
    '}',
    '',
    'export const ICON_PATHS = {',
  ];

  for (const [name, spec] of entries) {
    lines.push(`  ${JSON.stringify(name)}: {`);
    lines.push(`    viewBox: ${JSON.stringify(spec.viewBox)},`);
    lines.push('    primitives: [');
    for (const primitive of spec.primitives) {
      lines.push(`      ${JSON.stringify(primitive)},`);
    }
    lines.push('    ],');
    lines.push('  },');
  }

  lines.push('} as const satisfies Record<string, IconVectorSpec>;');
  lines.push('');
  lines.push('export type AppIconName = keyof typeof ICON_PATHS;');
  lines.push('');
  lines.push('export const ICON_NAMES = Object.keys(ICON_PATHS) as readonly AppIconName[];');
  lines.push('');

  return lines.join('\n');
}

async function main() {
  const { sourceDir, extraIcons } = parseArgs(process.argv.slice(2));
  let ephemeralDir = null;

  try {
    let svgDir = sourceDir;
    if (!svgDir) {
      ephemeralDir = mkdtempSync(path.join(tmpdir(), 'astewrist-ionicons-'));
      svgDir = await fetchIoniconsSvgs(ephemeralDir);
    }

    const validNames = collectValidSvgNames(svgDir);
    const discovered = discoverUsedIconNames(validNames);
    const iconNames = [...new Set([...discovered, ...extraIcons])].sort();

    if (iconNames.length === 0) {
      throw new Error('No icons discovered across apps/mobile/app and apps/mobile/src');
    }

    const entries = [];
    for (const name of iconNames) {
      const svgPath = path.join(svgDir, `${name}.svg`);
      if (!existsSync(svgPath)) {
        throw new Error(`Missing Ionicons SVG source for "${name}": ${svgPath}`);
      }
      const svgText = readFileSync(svgPath, 'utf8');
      entries.push([name, parseSvgFile(name, svgText)]);
    }

    mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    const output = formatTsOutput(entries);
    writeFileSync(OUTPUT_PATH, output, 'utf8');

    const byteSize = Buffer.byteLength(output, 'utf8');
    console.log(
      `Generated ${entries.length} vector SVG icons (${(byteSize / 1024).toFixed(1)} KB) -> ${path.relative(REPO_ROOT, OUTPUT_PATH)}`,
    );
  } finally {
    if (ephemeralDir) {
      rmSync(ephemeralDir, { recursive: true, force: true });
    }
  }
}

await main();
