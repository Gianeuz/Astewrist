// Lightweight checks for the app's JSX and static Expo routes. Actual navigation,
// permissions, asynchronous failures and generated controls still need UI tests.
import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';

const files = ['app', 'src'].flatMap(dir =>
  readdirSync('apps/mobile/' + dir, { recursive: true })
    .filter(file => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .map(file => dir + '/' + file.replaceAll('\\', '/')),
);
const routes = new Set();
for (const file of files) {
  if (!file.startsWith('app/') || file.endsWith('/_layout.tsx')) continue;
  const path = file.slice(3).replace(/(?:index)?\.tsx?$/, '');
  routes.add(path);
  routes.add(path.replace(/\/\([^)]+\)/g, ''));
}
const required = {
  ActionButton: 'onPress', Pressable: 'onPress', TactilePressable: 'onPress',
  ChipButton: 'onPress', Chip: 'onPress',
  TextInput: 'onChangeText', Field: 'onChange', SegmentedControl: 'onChange',
  Switch: 'onValueChange', Redirect: 'href',
};
const interactions = new Set([...Object.values(required), 'onClick', 'onSubmitEditing', 'onLongPress']);
const screens = new Set();
const checkedLinks = new Set();
let controls = 0;
let fields = 0;
const problems = [];
for (const file of files) {
  const source = ts.createSourceFile(file, readFileSync('apps/mobile/' + file, 'utf8'), ts.ScriptTarget.Latest, true);
  function visit(node) {
    const report = msg => problems.push(file + ':' + (source.getLineAndCharacterOfPosition(node.getStart()).line + 1) + ' ' + msg);
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(source);
      const attrs = new Map(node.attributes.properties.filter(ts.isJsxAttribute)
        .map(attr => [attr.name.getText(source), attr.initializer?.getText(source)]));
      if (Object.hasOwn(required, tag) || [...attrs.keys()].some(name => interactions.has(name))) {
        screens.add(file);
        controls++;
        if (Object.hasOwn(required, tag) && !attrs.get(required[tag])) report(tag + ' missing ' + required[tag]);
        for (const [name, value] of attrs) {
          if (interactions.has(name) && /^\{\s*(?:\(\)\s*=>\s*)?(?:undefined|null|\{\s*\})\s*\}$/.test(value))
            report('Empty handler for ' + tag);
        }
        if (tag === 'TextInput') {
          fields++;
          if (!attrs.has('accessibilityLabel')) report('Missing input label');
        }
      }
    }
    // Include route constants in recommendation data, alert actions and guides.
    // /retry is a study state key suffix. The other exceptions are web assets/API paths.
    if (ts.isStringLiteralLike(node) && /^\/(?:[a-z(]|$)/.test(node.text)) {
      const path = node.text.split(/[?#]/)[0];
      if (
        !['/retry', '/functions/v1', '/sw.js'].includes(path) &&
        !path.endsWith('.png') &&
        !path.endsWith('.svg')
      ) {
        checkedLinks.add(path);
        if (!routes.has(path)) report('Unknown route ' + path);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log(`Checked ${controls} JSX controls in ${screens.size} files, including ${fields} inputs and ${checkedLinks.size} literal route paths.`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exitCode = 1;
}
