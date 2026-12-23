// Elyx resolves the layout. This checks the standalone project's dependencies and navigation.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, posix, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const names = (s, re) => [...s.matchAll(re)].map((m) => m[1]);

// Skip dependency trees before traversing them. A local import must resolve
// to a regular project file, even when the project is inside another checkout.
function* projectFiles(folder = '') {
  for (const entry of readdirSync(resolve(root, folder), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const path = posix.join(folder, entry.name);
    if (entry.isDirectory()) yield* projectFiles(path);
    else if (entry.isFile()) yield path;
  }
}
const files = new Set(projectFiles());
function localFile(file, path) {
  const target = path.startsWith('.') ? posix.join(posix.dirname(file), path) : path;
  assert(files.has(target), file + ' has a missing or external import ' + path);
  return target;
}

const previewPackage = JSON.parse(read('code/package.json'));
assert.equal(previewPackage.private, true);
assert.equal(previewPackage.elyx.root, './RenderRoot.jsx#RenderRoot');
const { dependencies, devDependencies } = previewPackage;
const lock = read('code/pnpm-lock.yaml');
const packages = { ...dependencies, ...devDependencies };
assert.deepEqual(Object.keys(packages).sort(), [
  '@mantine/core',
  '@mantine/hooks',
  '@types/react',
  'react',
  'react-dom',
]);
for (const [name, version] of Object.entries(packages)) {
  assert.match(version, /^\d+\.\d+\.\d+$/, name + ' needs an exact version');
  assert(lock.includes(name + '@' + version), name + ' lockfile');
  if (process.argv.includes('--render')) {
    const path = 'code/node_modules/' + name + '/package.json';
    assert(
      realpathSync(resolve(root, path)).startsWith(resolve(root, 'code/node_modules') + sep),
      name + ' installation'
    );
    assert.equal(JSON.parse(read(path)).version, version, name + ' installed version');
  }
}

// Keep preview imports explicit and local. Only declared packages may be bare imports.
for (const file of files) {
  if (!file.startsWith('code/') || !/\.(?:[cm]?[jt]sx?|css)$/.test(file)) continue;
  const text = read(file);
  assert.doesNotMatch(text, /\b(?:require|import)\s*\((?!\s*['"])/, file + ' needs literal imports');
  const imports = names(text, /\b(?:from|import|require)\s*(?:\(\s*)?['"]([^'"]+)['"]/g);
  if (file.endsWith('.css')) imports.push(...names(text, /url\(\s*['"]?([^)'"]+)/g));
  for (const path of imports) {
    if (path.startsWith('.')) localFile(file, path);
    else {
      const declared = Object.keys(dependencies).some((name) => path === name || path.startsWith(name + '/'));
      assert(declared && !path.includes('..'), file + ' imports ' + path);
    }
  }
}

const designs = [...files].filter((file) => file.endsWith('.elyx'));
const sources = new Map(designs.map((file) => [file, read(file)]));
const screenFiles = designs.filter((file) => file.startsWith('screens/'));
const screens = new Map(screenFiles.map((file) => [basename(file, '.elyx'), file]));
assert.equal(screens.size, screenFiles.length, 'Screen filenames must be unique across folders');
const baseScreens = screenFiles.filter((file) => !file.startsWith('screens/mobile/drawers/'));
assert(baseScreens.length >= 151, 'Incomplete screen catalogue');
const destinations = (s) => names(s, /\btarget:\s+\w+\.(\w+)/g);
const instances = (s) => names(s, /= frame : \w+\.(\w+)/g);
const catalogue = read('blocks/directory.elyx');
const adapters = new Set();
const components = new Set();
// Boards outside the product screens that the directory links to.
const linkedBoards = new Set(['DesignSystem.elyx', 'flows/Store.elyx']);
const covered = new Set();
const incoming = new Set();
let connections = 0;
for (const [file, text] of sources) {
  assert.doesNotMatch(text, /\bmeta\s*:\s*\{[^}]*\bcode\s*:/, file + ' contains an implementation link');
  const imports = new Map();
  for (const [, path, alias] of text.matchAll(/^\s*(?:import|use)\s+"([^"]+)"(?:\s+as\s+([\w-]+))?/gm)) {
    const target = localFile(file, path);
    if (alias) imports.set(alias, target);
    if (/\.[cm]?[jt]sx?$/.test(target)) {
      assert(/^code\/[\w-]+\.jsx$/.test(target), file + ' must use a local JSX adapter');
      adapters.add(target);
    }
  }
  for (const [, alias, symbol] of text.matchAll(/= frame : ([\w-]+)\.([\w-]+)/g)) {
    const target = imports.get(alias);
    assert(target, file + ' has no import for ' + alias);
    if (adapters.has(target)) components.add(target + '#' + symbol);
    else {
      assert(sources.get(target)?.includes('export ' + symbol + ' = frame'), file + ' missing ' + alias + '.' + symbol);
      if (file.startsWith('flows/') && screens.get(symbol) === target) covered.add(symbol);
    }
  }
  // Overriding a code instance replaces all props, even for a label edit.
  for (const [, variant, props] of text.matchAll(/= frame : \w+\.(\w+Action) \{[^{}]*?props: \{([^{}]*)\}/g)) {
    const where = file + ' ' + variant;
    if (/disabled/i.test(variant)) assert.match(props, /disabled: \.true/, where);
    if (/destructive/i.test(variant)) assert.match(props, /danger: \.true/, where);
    if (/subtle/i.test(variant)) assert.match(props, /variant: "subtle"/, where);
    if (/outline/i.test(variant)) assert.match(props, /variant: "default"/, where);
    if (/light/i.test(variant)) assert.match(props, /variant: "light"/, where);
  }
  for (const [, alias, id] of text.matchAll(/\btarget:\s+(?:([\w-]+)\.)?([\w-]+)/g)) {
    const target = alias ? imports.get(alias) : file;
    connections++;
    if (linkedBoards.has(target)) {
      assert(sources.get(target).includes('export ' + id + ' = frame'), file + ' has no board ' + id);
      continue;
    }
    assert(screens.has(id) && screens.get(id) === target, file + ' has an invalid destination ' + id);
    if (file !== 'blocks/directory.elyx' && file !== target) incoming.add(id);
  }
}
const listed = destinations(catalogue).filter((id) => screens.has(id));
assert.deepEqual(listed.sort(), [...screens.keys()].sort(), 'The directory must list each screen once');
for (const [id, path] of screens) {
  assert(incoming.has(id), path + ' is only reachable from the directory');
  assert(covered.has(id), path + ' is absent from the flow boards');
  assert(sources.get(path).includes('export ' + id + ' = frame'), path + ' must export its screen');
}

const pages = ['General', 'Subtitles', 'Styles', 'Glossary', 'Providers', 'Sites', 'Cache', 'Backup', 'About'];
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
const boards = ['Settings', 'NarrowSettings', 'EnglishSettings', 'TabletSettings'];
for (const [index, { prefix, views: group }] of modes.entries()) {
  assert.deepEqual(instances(read('flows/' + boards[index] + '.elyx')), group, boards[index] + ' section order');
  if (prefix === 'mobile') {
    checkMobileNavigation(group);
    continue;
  }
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

// Match a named frame or override up to its closing brace in normalized Elyx.
function layer(text, name) {
  const pattern = '^([ \\t]*)(?:export )?' + name + '(?: = frame(?: : [\\w.-]+)?)? \\{';
  const match = text.match(new RegExp(pattern + '(?:[^\\n]*\\}|[\\s\\S]*?^\\1\\})', 'm'));
  assert(match, 'Missing layer ' + name);
  return match[0];
}

function checkMobileNavigation(group) {
  // Closing a drawer must preserve the originating detail view and its draft.
  const origins = new Map(group.map((id) => [id, id]));
  for (const [detail, section] of Object.entries({
    Requests: 'Subtitles',
    Terms: 'Glossary',
    EngineDraft: 'Providers',
    Parameters: 'Providers',
    SiteRule: 'Sites',
    CacheDraft: 'Cache',
    CacheSaved: 'Cache',
    ResetDone: 'Backup',
    OpenLicense: 'About',
  })) {
    origins.set(detail + 'Mobile', section + 'Mobile');
  }

  // The shared children list sets the display order. Override order can vary.
  const rows = pages.map((page) => page.toLowerCase());
  const panel = layer(read('blocks/navigation-mobile.elyx'), 'drawerPanel');
  const children = layer(panel, 'items').match(/children:\s*\[([^\]]+)\]/);
  assert(children, 'Missing drawer rows');
  assert.deepEqual(names(children[1], /(\w+)/g), rows, 'Mobile section order');
  const board = instances(read('flows/MobileNavigation.elyx'));
  for (const [id, active] of origins) {
    const drawer = id + 'Drawer';
    assert.equal(board.filter((name) => name === drawer).length, 1, drawer + ' flow coverage');
    const header = layer(read(screens.get(id)), 'navFrame');
    assert.equal(instances(header)[0], 'header', id + ' mobile header');
    assert.deepEqual(destinations(layer(header, 'menuButton')), [drawer], id + ' menu');
    const text = read(screens.get(drawer));
    assert.equal(instances(layer(text, 'origin'))[0], id, drawer + ' background');
    assert.deepEqual(destinations(layer(text, 'scrim')), [id], drawer + ' scrim');
    const overlay = layer(text, 'panel');
    assert.equal(instances(overlay)[0], 'drawerPanel', drawer + ' panel');
    assert.deepEqual(destinations(layer(layer(overlay, 'header'), 'close')), [id], drawer + ' close');
    const items = layer(overlay, 'items');
    const selected = names(items, /@with-variant\(\w+\.drawerItemActive\)\s+(\w+)\s*\{/g);
    assert.deepEqual(selected, [rows[group.indexOf(active)]], drawer + ' active section');
    for (const [i, row] of rows.entries()) {
      const target = group[i] === active ? id : group[i];
      assert.deepEqual(destinations(layer(items, row)), [target], drawer + ' ' + row);
    }
  }
  // Transient menus and dialogs inherit the header from their underlying screen.
  for (const [overlay, origin] of Object.entries({
    CreateStyle: 'Styles',
    EnginePicker: 'Providers',
    GlossaryPresets: 'Glossary',
    LanguageMenu: 'General',
    ResetPrompt: 'Backup',
  })) {
    const base = layer(read(screens.get(overlay + 'Mobile')), 'instance');
    assert.equal(instances(base)[0], origin + 'Mobile', overlay + ' background');
    assert.doesNotMatch(base, /\b(?:navFrame|menuButton)\s*\{/, overlay + ' header override');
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

// Keep each example and the FAQ within its language and viewport.
const websiteTabs = { reading: '', selection: 'Selection', writing: 'Writing', subtitles: 'Subtitles' };
for (const [prefix, block] of [
  ['Website', 'sections'],
  ['WebsiteEnglish', 'english'],
  ['WebsiteMobile', 'mobile'],
  ['WebsiteMobileEnglish', 'mobileenglish'],
]) {
  const shared = read('blocks/site-' + block + '.elyx');
  assert.deepEqual(destinations(layer(shared, 'faq')), [prefix + 'FAQ'], prefix + ' FAQ');
  const tabs = Object.values(websiteTabs).map((suffix) => prefix + suffix);
  const bilingual = prefix + 'Subtitles';
  const original = bilingual + 'Original';
  for (const id of [...tabs, original, prefix + 'FAQ']) {
    const screen = read(screens.get(id));
    const row = layer(screen, 'experienceTabs');
    const active = id === original ? bilingual : id;
    const expected = tabs.filter((tab) => tab !== active);
    for (const [name, suffix] of Object.entries(websiteTabs)) {
      const target = prefix + suffix;
      if (target !== active) assert.deepEqual(destinations(layer(row, name)), [target], id + ' ' + name);
    }
    if (active === bilingual) {
      const other = id === original ? bilingual : original;
      assert.deepEqual(destinations(layer(screen, 'toggle')), [other], id + ' subtitle switch');
      expected.push(other);
    }
    assert.deepEqual(new Set(routes(id)), new Set(expected), id + ' experience destinations');
  }
}

// All gallery entries have distinct local vectors and matching captions.
const icons = read('controls/icons.elyx');
const vectors = new Map(
  [...icons.matchAll(/import "(resources\/assets\/[^"]+\.svg)" as art(\w+)/g)].map(([, path, name]) => [name, path])
);
const glyphs = names(icons, /\bcontents: art(\w+)/g);
assert.equal(new Set(vectors.values()).size, 30, 'Expected 30 icon assets');
assert.deepEqual(glyphs.slice().sort(), [...vectors.keys()].sort(), 'Icon gallery coverage');
assert.deepEqual(glyphs, names(icons, /caption = text \{[^}]*contents: "(\w+)Icon"/g), 'Icon captions');
for (const path of vectors.values()) assert.match(read(path), /<svg\b/, path);

// Native layers and Mantine consume the same six ten-step color ramps.
const palette = read('tokens/palette.elyx');
const ramps = await import('../code/palette.js');
for (const name of ['cinnabarLight', 'cinnabarDark', 'dangerLight', 'dangerDark', 'sand', 'charcoal']) {
  const scope = palette.split('export ' + name + ' = tokens {')[1]?.split('}')[0];
  assert(scope, name + ' is absent from the design palette');
  const colors = [...scope.matchAll(/shade(\d): rgb\(([^)]+)\)/g)].map(([, shade, rgb], index) => {
    assert.equal(Number(shade), index, name + ' shade order');
    return (
      '#' +
      rgb
        .split(',')
        .map((p) =>
          Math.round(parseFloat(p) * 2.55)
            .toString(16)
            .padStart(2, '0')
        )
        .join('')
    );
  });
  assert.equal(colors.length, 10, name);
  assert.deepEqual(
    colors,
    ramps[name].map((color) => color.toLowerCase()),
    name + ' palette mismatch'
  );
}

const presets = ['blend', 'dim', 'underline', 'dashed', 'dotted', 'wavy', 'highlight', 'blockquote', 'card', 'blur'];
for (const { prefix } of modes) {
  for (const preset of presets) {
    const id = (prefix ? prefix + preset[0].toUpperCase() + preset.slice(1) : preset) + 'Sample';
    assert(sources.get('blocks/style-preview.elyx').includes('export ' + id + ' = frame'), 'Missing ' + id);
  }
}
console.log(
  'Verified ' +
    screens.size +
    ' screens, ' +
    modes.length * pages.length +
    ' settings views, ' +
    connections +
    ' connections, ' +
    components.size +
    ' local code components and ' +
    vectors.size +
    ' icon assets.'
);

if (process.argv.includes('--render')) {
  const { review } = await import('./review.mjs');
  await review({ root, designs, screens, modes, adapters, components, presets });
}
