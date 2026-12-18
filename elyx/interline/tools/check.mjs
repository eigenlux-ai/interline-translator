// Run after elyx normalize. Elyx checks syntax and resolution. This checks product coverage.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const repo = resolve(root, '../..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const source = (path) => readFileSync(resolve(repo, path), 'utf8');
const designs = readdirSync(root, { recursive: true })
  .filter((file) => file.endsWith('.elyx'))
  .map((file) => file.split(sep).join('/'));
const screenFiles = designs.filter((file) => file.startsWith('screens/'));
const screens = new Map(screenFiles.map((file) => [basename(file, '.elyx'), file]));
assert.equal(screens.size, screenFiles.length, 'Screen filenames must be unique across folders');
const names = (s, re) => [...s.matchAll(re)].map((m) => m[1]);
const destinations = (s) => names(s, /\btarget:\s+\w+\.(\w+)/g);
const instances = (s) => names(s, /= frame : \w+\.(\w+)/g);
const catalogue = read('blocks/directory.elyx');
const covered = new Set(designs.filter((p) => p.startsWith('flows/')).flatMap((p) => instances(read(p))));
const incoming = new Set();
let connections = 0;
for (const file of designs) {
  const text = read(file);
  const imports = new Map([...text.matchAll(/import "([^"]+)" as (\w+)/g)].map(([, path, alias]) => [alias, path]));
  for (const [, alias, id] of text.matchAll(/\btarget:\s+(\w+)\.(\w+)/g)) {
    const target = imports.get(alias);
    if (target === 'DesignSystem.elyx' && id === 'Controls') continue;
    assert(screens.has(id) && screens.get(id) === target, file + ' has an invalid destination ' + alias + '.' + id);
    if (file !== 'blocks/directory.elyx' && file !== target) incoming.add(id);
    connections++;
  }
}
const listed = destinations(catalogue).filter((id) => screens.has(id));
assert.deepEqual(listed.sort(), [...screens.keys()].sort(), 'The directory must list each screen once');
for (const [id, path] of screens) {
  assert(incoming.has(id), path + ' is only reachable from the directory');
  assert(covered.has(id), path + ' is absent from the flow boards');
  assert(read(path).includes('code: "'), path + ' has no source reference');
}

const nav = names(source('src/react-app/apps/options/App.tsx'), /\{ id: '([^']+)', label: m\./g);
assert(nav.length, 'Could not find OptionsApp navigation');
const pages = nav.map((id) => (id === 'video-subtitles' ? 'Subtitles' : id[0].toUpperCase() + id.slice(1)));
const overview = instances(read('index.elyx'));
for (const page of [...pages, ...pages.map((p) => p + 'Mobile'), 'directory']) {
  assert.equal(overview.filter((view) => view === page).length, 1, 'index.elyx must include ' + page + ' once');
}
const prefixedPages = (mode) => pages.map((p) => mode + (p === 'General' ? 'Settings' : p));
const modes = [
  { context: '', prefix: '', views: pages },
  { context: 'media=mobile', prefix: 'mobile', views: pages.map((p) => p + 'Mobile') },
  { context: 'lang=en', prefix: 'english', views: prefixedPages('English') },
  { context: 'media=tablet', prefix: 'tablet', views: prefixedPages('Tablet') },
];
for (const { views: group } of modes) {
  for (const id of group) {
    const text = read(screens.get(id));
    const rail = text.slice(text.indexOf('navFrame = frame'), text.indexOf('workspace = frame'));
    assert.deepEqual(
      destinations(rail),
      group.filter((p) => p !== id),
      id + ' navigation'
    );
    assert.equal(instances(rail).filter((x) => x.endsWith('ItemActive')).length, 1, id + ' active section');
  }
}

// Check state changes that must keep their provider, viewport or language.
const routes = (id) => destinations(read(screens.get(id)));
for (const [closed, expanded] of [
  ['EngineDraft', 'Parameters'],
  ['Compatible', 'CompatibleParameters'],
  ['EditEngine', 'LocalParameters'],
  ['ImportedEngine', 'ImportedParameters'],
  ['EngineDraftMobile', 'ParametersMobile'],
]) {
  assert(routes(closed).includes(expanded) && routes(expanded).includes(closed), closed + ' parameter toggle');
}
assert(routes('TestFailure').includes('ImportedParameters'));
assert(routes('EnglishSettings').includes('EnglishInputLanguages'));
assert(routes('General').includes('InputLanguages'));
for (const [origin, expected] of [
  [screens.get('ImportedEngine'), ['EnabledEngine', 'TestFailure']],
  [screens.get('ImportedParameters'), ['EnabledEngine', 'TestFailure']],
  [screens.get('SelectionLoading'), ['SelectionCard', 'SelectionError', 'ProviderNotice']],
  ['blocks/translation.elyx', ['ReadOriginal', 'ReadTranslation']],
  ['blocks/dialogs.elyx', ['CacheSaved', 'CacheFailed']],
  ['blocks/confirmations.elyx', ['ResetDone', 'ResetFailed']],
  [screens.get('ImportPreview'), ['ImportDone', 'ImportFailed']],
]) {
  const targets = destinations(read(origin));
  for (const target of expected) assert(targets.includes(target), origin + ' is missing ' + target);
}
for (const prefix of ['Website', 'WebsiteEnglish', 'WebsiteMobile', 'WebsiteMobileEnglish']) {
  const tabs = [prefix, prefix + 'Selection', prefix + 'Writing'];
  for (const id of [...tabs, prefix + 'FAQ']) {
    assert.deepEqual(new Set(routes(id)), new Set(tabs.filter((tab) => tab !== id)), id + ' experience tabs');
  }
}

const links = new Set();
for (const file of designs) {
  for (const link of names(read(file), /\bcode:\s*"([^"]+)"/g)) links.add(link);
}
for (const link of links) {
  const [path, symbol] = link.split('#');
  const text = source(path);
  if (symbol) assert(new RegExp('\\b(?:function|class|const|let)\\s+' + symbol + '\\b').test(text), link);
}

const icons = source('src/react-app/components/icons.tsx');
assert.deepEqual(
  instances(read('controls/react-icons.elyx'))
    .filter((k) => k.endsWith('Icon'))
    .sort(),
  names(icons, /export function (\w+Icon)\(/g).sort(),
  'React icon exports'
);

const palette = read('tokens/palette.elyx');
for (const file of ['theme', 'color-ramps']) {
  const text = source('src/react-app/managers/VisualManager/' + file + '.ts');
  for (const [, name, table] of text.matchAll(/const (\w+): MantineColorsTuple = \[([\s\S]*?)\];/g)) {
    const scope = palette.split('export ' + name + ' = tokens {')[1]?.split('}')[0];
    assert(scope, name + ' is absent from the design palette');
    const bytes = names(scope, /shade\d: rgb\(([^)]+)\)/g).map((rgb) =>
      rgb
        .split(',')
        .map((p) =>
          Math.round(parseFloat(p) * 2.55)
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
    assert.deepEqual(bytes, names(table.toLowerCase(), /'#([a-f0-9]{6})'/g), name);
  }
}
console.log(
  'Verified ' +
    screens.size +
    ' screens, ' +
    modes.length * pages.length +
    ' settings views, ' +
    connections +
    ' screen connections and ' +
    links.size +
    ' source references.'
);

if (process.argv.includes('--render')) {
  const styles = source('src/data/models/config.ts').match(/const BILINGUAL_STYLES = \[([\s\S]*?)\]/);
  assert(styles, 'Could not find BILINGUAL_STYLES');
  const { review } = await import('./review.mjs');
  await review({ root, designs, screens, modes, presets: names(styles[1], /'(\w+)'/g) });
}
