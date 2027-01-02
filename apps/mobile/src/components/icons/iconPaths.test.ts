import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { ICON_NAMES, ICON_PATHS, type IconPrimitive } from './iconPaths';

function resolveMobileRoot(): string {
  const cwd = ts.sys.getCurrentDirectory().replaceAll('\\', '/');
  if (ts.sys.fileExists(`${cwd}/tsconfig.json`) && ts.sys.fileExists(`${cwd}/app/_layout.tsx`)) {
    return cwd;
  }
  const nested = `${cwd}/apps/mobile`;
  if (ts.sys.fileExists(`${nested}/tsconfig.json`)) {
    return nested;
  }
  throw new Error(`Could not locate apps/mobile from ${cwd}`);
}

const VALID_LINECAPS = new Set(['butt', 'round', 'square']);
const VALID_LINEJOINS = new Set(['miter', 'round', 'bevel']);

function isIconUnionType(type: ts.Type | undefined): boolean {
  if (!type) return false;
  if (type.aliasSymbol?.name === 'AppIconName') return true;
  if (!type.isUnion()) return false;
  const stringLiterals = type.types.filter((part) => part.isStringLiteral());
  if (stringLiterals.length < 100) return false;
  let hasHomeOutline = false;
  let hasSettingsOutline = false;
  for (const part of stringLiterals) {
    if (part.value === 'home-outline') hasHomeOutline = true;
    else if (part.value === 'settings-outline') hasSettingsOutline = true;
    if (hasHomeOutline && hasSettingsOutline) return true;
  }
  return false;
}

function collectLiteralsFromType(type: ts.Type | undefined, out: Set<string>) {
  if (!type) return;
  if (type.isStringLiteral()) {
    out.add(type.value);
    return;
  }
  if (type.isUnion()) {
    if (type.types.length > 100 || type.aliasSymbol?.name === 'AppIconName') return;
    for (const part of type.types) collectLiteralsFromType(part, out);
  }
}

function collectValueLiteralsFromAst(node: ts.Node, out: Set<string>) {
  if (ts.isStringLiteralLike(node)) {
    out.add(node.text);
    return;
  }
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node)
  ) {
    collectValueLiteralsFromAst(node.expression, out);
    return;
  }
  if (ts.isConditionalExpression(node)) {
    collectValueLiteralsFromAst(node.whenTrue, out);
    collectValueLiteralsFromAst(node.whenFalse, out);
    return;
  }
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken) {
      collectValueLiteralsFromAst(node.left, out);
      collectValueLiteralsFromAst(node.right, out);
    } else if (op === ts.SyntaxKind.AmpersandAmpersandToken) {
      collectValueLiteralsFromAst(node.right, out);
    }
  }
}

function collectReferencedMobileIcons(): Set<string> {
  const mobileRoot = resolveMobileRoot();
  const tsConfigPath = `${mobileRoot}/tsconfig.json`;
  const configFile = ts.readConfigFile(tsConfigPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, mobileRoot);
  const program = ts.createProgram(parsed.fileNames, { ...parsed.options, noEmit: true });
  const checker = program.getTypeChecker();

  const referenced = new Set<string>();
  const normalizedRoot = `${mobileRoot.replace(/\/+$/, '')}/`;

  for (const sf of program.getSourceFiles()) {
    if (sf.isDeclarationFile || sf.fileName.includes('node_modules')) continue;
    const normalizedFile = sf.fileName.replaceAll('\\', '/');
    if (!normalizedFile.startsWith(normalizedRoot)) continue;
    const rel = normalizedFile.slice(normalizedRoot.length);
    if (!rel.startsWith('app/') && !rel.startsWith('src/')) continue;
    if (rel.startsWith('src/components/icons/')) continue;
    if (/\.test\.tsx?$/.test(rel)) continue;

    const visit = (node: ts.Node) => {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const tag = node.tagName.getText(sf);
        for (const attr of node.attributes.properties) {
          if (!ts.isJsxAttribute(attr) || !attr.initializer) continue;
          const attrName = attr.name.getText(sf);
          const expr = ts.isStringLiteral(attr.initializer)
            ? attr.initializer
            : ts.isJsxExpression(attr.initializer)
              ? attr.initializer.expression
              : undefined;
          if (!expr) continue;

          const ctxType = checker.getContextualType(expr);
          const isDirectIconTag = (tag === 'Ionicons' || tag === 'AppIcon') && attrName === 'name';
          if (isDirectIconTag || isIconUnionType(ctxType)) {
            collectLiteralsFromType(checker.getTypeAtLocation(expr), referenced);
            collectValueLiteralsFromAst(expr, referenced);
          }
        }
      }

      if (ts.isStringLiteralLike(node)) {
        const ctxType = checker.getContextualType(node);
        if (isIconUnionType(ctxType)) {
          referenced.add(node.text);
        }
      }

      ts.forEachChild(node, visit);
    };

    visit(sf);
  }

  return referenced;
}

function assertValidPrimitive(iconName: string, primitive: IconPrimitive) {
  const hasVisiblePaint = primitive.fill !== 'none' || primitive.stroke === 'currentColor';
  expect(hasVisiblePaint, `${iconName} primitive must have fill or stroke`).toBe(true);

  if (primitive.strokeWidth !== undefined) {
    expect(Number.isFinite(primitive.strokeWidth) && primitive.strokeWidth > 0).toBe(true);
  }
  if (primitive.strokeMiterlimit !== undefined) {
    expect(Number.isFinite(primitive.strokeMiterlimit) && primitive.strokeMiterlimit > 0).toBe(true);
  }
  if (primitive.strokeLinecap !== undefined) {
    expect(VALID_LINECAPS.has(primitive.strokeLinecap)).toBe(true);
  }
  if (primitive.strokeLinejoin !== undefined) {
    expect(VALID_LINEJOINS.has(primitive.strokeLinejoin)).toBe(true);
  }

  switch (primitive.tag) {
    case 'path':
      expect(primitive.d.trim().length, `${iconName} empty path`).toBeGreaterThan(0);
      expect(/^[Mm]/.test(primitive.d.trim()), `${iconName} invalid path start`).toBe(true);
      break;
    case 'circle':
      expect(Number.isFinite(primitive.cx)).toBe(true);
      expect(Number.isFinite(primitive.cy)).toBe(true);
      expect(Number.isFinite(primitive.r) && primitive.r > 0).toBe(true);
      break;
    case 'ellipse':
      expect(Number.isFinite(primitive.cx)).toBe(true);
      expect(Number.isFinite(primitive.cy)).toBe(true);
      expect(Number.isFinite(primitive.rx) && primitive.rx > 0).toBe(true);
      expect(Number.isFinite(primitive.ry) && primitive.ry > 0).toBe(true);
      break;
    case 'rect':
      expect(Number.isFinite(primitive.x)).toBe(true);
      expect(Number.isFinite(primitive.y)).toBe(true);
      expect(Number.isFinite(primitive.width) && primitive.width > 0).toBe(true);
      expect(Number.isFinite(primitive.height) && primitive.height > 0).toBe(true);
      if (primitive.rx !== undefined) expect(Number.isFinite(primitive.rx) && primitive.rx >= 0).toBe(true);
      if (primitive.ry !== undefined) expect(Number.isFinite(primitive.ry) && primitive.ry >= 0).toBe(true);
      break;
    case 'line':
      expect(Number.isFinite(primitive.x1)).toBe(true);
      expect(Number.isFinite(primitive.y1)).toBe(true);
      expect(Number.isFinite(primitive.x2)).toBe(true);
      expect(Number.isFinite(primitive.y2)).toBe(true);
      break;
    case 'polyline':
    case 'polygon':
      expect(primitive.points.trim().length, `${iconName} empty ${primitive.tag} points`).toBeGreaterThan(0);
      break;
  }
}

describe('Pure-SVG iconPaths registry', () => {
  it('stores sorted, non-empty, valid vector geometry for every registered icon', () => {
    expect(ICON_NAMES.length).toBeGreaterThanOrEqual(141);
    expect([...ICON_NAMES]).toEqual([...ICON_NAMES].sort());
    expect(new Set(ICON_NAMES).size).toBe(ICON_NAMES.length);

    for (const name of ICON_NAMES) {
      const spec = ICON_PATHS[name];
      expect(spec.viewBox, `${name} viewBox`).toBe('0 0 512 512');
      expect(spec.primitives.length, `${name} primitives`).toBeGreaterThan(0);
      for (const primitive of spec.primitives) {
        assertValidPrimitive(name, primitive);
      }
    }
  });

  it('includes every icon name referenced across apps/mobile/app and apps/mobile/src', () => {
    const referenced = collectReferencedMobileIcons();
    expect(referenced.size).toBeGreaterThanOrEqual(141);

    const registered = new Set<string>(ICON_NAMES);
    const missing = [...referenced].filter((name) => !registered.has(name)).sort();
    expect(missing, `Missing SVG icons in iconPaths.ts: ${missing.join(', ')}`).toEqual([]);
  }, 20_000);
});
