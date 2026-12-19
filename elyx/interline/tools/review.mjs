// Optional full render pass for baseline reviews. The CLI resolves one context per invocation.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const reference = (node) => node.instanceOf?.variant ?? node.instanceOf;
const symbol = (node) => reference(node)?.symbol;

function* layers(node) {
  yield node;
  for (const child of node.children) yield* layers(child);
}

// Wrappers may crop or position a screen, but must preserve its layers, variants and copy.
function content(screen) {
  return JSON.stringify(
    [...layers(screen)]
      .slice(1)
      .map((n) => [n.type, n.symbol, symbol(n), n.children.length, n.hidden, n.text?.content, n.code])
  );
}

function checkTextBounds(layer, location) {
  for (const label of layer.children.filter((n) => n.text)) {
    const right = label.position.x + label.resolvedSize.width;
    assert(right <= layer.resolvedSize.width + 1, location + ' overflowing text ' + label.text.content);
  }
}

function checkGeneral(screen, prefix, presets, location) {
  const nodes = [...layers(screen)];
  const samples = nodes.filter((n) => reference(n)?.file.endsWith(join('blocks', 'style-preview.elyx')));
  const expected = presets
    .map((id) => id + 'Sample')
    .map((id) => (prefix ? prefix + id[0].toUpperCase() + id.slice(1) : id));
  assert.deepEqual(samples.map(symbol), expected, location + ' appearance choices');
  for (const sample of samples) {
    assert(!sample.hidden && sample.children.length, location + ' empty ' + symbol(sample));
    for (const layer of layers(sample)) checkTextBounds(layer, location);
  }
  const locale = prefix === 'english' ? 'en' : 'zh';
  const fonts = nodes.filter((n) => n.code?.export === 'TypefacePicker');
  assert.equal(fonts.length, 1, location + ' typeface picker');
  assert.deepEqual(fonts[0].code.props, { locale, value: 'kai' }, location + ' typeface selection');
  const download = nodes.find((n) => n.symbol === 'downloadModel')?.code;
  assert.equal(download?.export, 'ActionButton', location);
  assert.deepEqual(
    download.props,
    {
      label: locale === 'en' ? 'Download model' : '下载模型',
      size: 'compact-sm',
      variant: 'subtle',
    },
    location
  );
  for (const group of ['trigger', 'display', 'appearance']) {
    const segment = nodes.find((n) => n.code?.export === 'Segments' && n.code.props.group === group);
    assert(segment && (segment.code.props.locale ?? 'zh') === locale, location + ' ' + group);
  }
}

// Elyx 1.0.1 reports a few browser-only Mantine styles on every invocation.
// The provider controls the scheme directly and closed fields have no popup.
// Keep other diagnostics fatal, including any component that fails to render.
function knownStyleWarning(line, stylesheet, components) {
  if (line === 'warning: ' + stylesheet + ': Unsupported selector: .m_f2d85dd2::-ms-reveal') return true;
  const match = line.match(/^warning: code\/(\w+\.jsx#\w+): Unsupported: (.+)$/);
  if (!match) return false;
  const [, component, style] = match;
  if (!components.has('code/' + component)) return false;
  if (style === 'color-scheme: var(--mantine-color-scheme)') return true;
  if (component === 'controls.jsx#ActionButton')
    return ['text-box-edge: cap alphabetic', 'text-box-trim: trim-both'].includes(style);
  if (component === 'Appearance.jsx#TypefacePicker')
    return style === 'text-wrap: var(--text-text-wrap, var(--mantine-text-wrap))';
  return (
    /^controls\.jsx#(SelectField|MultiSelect|Autocomplete)$/.test(component) &&
    /^border-(color|style|width): 1px solid var\(--popover-border-color\)$/.test(style)
  );
}

function checkControl(node, location) {
  const { export: name, props } = node.code;
  const { width, height } = node.resolvedSize;
  const where = location + ' ' + node.symbol + ' (' + name + ')';
  assert(!node.hidden && width > 0 && height > 0, where + ' invisible control');
  if (name === 'ActionButton') {
    assert(props.label?.trim(), where + ' missing button label');
    const sizes = { sm: 36, xs: 30, 'compact-sm': 26, 'compact-xs': 22 };
    assert(Math.abs(height - sizes[props.size ?? 'sm']) <= 1, where + ' incorrect button size');
  }
  if (name === 'Switch' || name === 'Radio') assert.equal(typeof props.checked, 'boolean', where);
  if (name === 'SelectField') assert(props.value?.trim(), where + ' missing selected option');
  if (name === 'PreferenceNumberInput') assert(props.min <= props.value && props.value <= props.max, where);
  if (name === 'Segments') {
    const counts = { trigger: 4, display: 3, subtitles: 3, appearance: 3, sites: 3, font: 2, duration: 5, expiry: 2 };
    assert(Number.isInteger(props.selected) && props.selected >= 0 && props.selected < counts[props.group], where);
  }
}

export async function review({ root, designs, screens, modes, adapters, components, presets }) {
  const localPath = (file) => relative(root, file).split(sep).join('/');
  const stylesheet = localPath(await realpath(join(root, 'code/node_modules/@mantine/core/styles.css')));
  const output = await mkdtemp(join(tmpdir(), 'interline-elyx-'));
  console.log('Rendering to ' + output);
  const warnings = new Map();
  async function invoke(location, ...command) {
    const { stdout, stderr } = await run('elyx', command, { cwd: root, maxBuffer: 128 * 1024 * 1024 });
    for (const line of stderr.trim().split(/\r?\n/).filter(Boolean)) {
      assert(knownStyleWarning(line, stylesheet, components), location + ' ' + line);
      warnings.set(line, (warnings.get(line) ?? 0) + 1);
    }
    return stdout;
  }
  // Preview returns a successful exit code even when a component throws.
  const previews = new Set();
  for (const file of adapters) {
    const report = JSON.parse(await invoke(file, 'code', 'preview', file, '-o', join(output, 'code')));
    assert.equal(report.root, join(root, 'code', 'RenderRoot.jsx#RenderRoot'), file);
    assert(report.components.length, file + ' has no previewable components');
    for (const component of report.components) {
      const key = file + '#' + component.export;
      assert.equal(component.status, 'rendered', key);
      assert(component.image && component.size.width > 0 && component.size.height > 0, key);
      previews.add(key);
    }
  }
  for (const key of components) assert(previews.has(key), key + ' has no successful preview');
  const general = new Map(modes.map(({ views, prefix }) => [views[0], prefix]));
  const byScreen = new Map();
  const copies = [];
  const jobs = [];
  for (const file of designs.filter((path) => !path.startsWith('tokens/'))) {
    for (const theme of ['light', 'dark']) {
      const contextual = file === 'flows/SettingsByContext.elyx';
      for (const { context, views } of contextual ? modes : [modes[0]]) {
        jobs.push(async () => {
          const image = join(output, theme, context, file.replace(/\.elyx$/, '.png'));
          await mkdir(dirname(image), { recursive: true });
          const args = theme === 'dark' ? ['--context', 'appearance=dark'] : [];
          if (context) args.push('--context', context);
          const location = [file, theme, context].filter(Boolean).join(' ');
          const cli = (...command) => invoke(location, ...command, ...args);
          await cli('render', file, '--no-annotations', '--no-connections', '--max-size', '1600', '-o', image);
          const { tree } = JSON.parse(await cli('tree', file, '--depth', 'full'));
          assert(tree.children.length, location + ' empty board');
          if (contextual) {
            assert.deepEqual(
              tree.children.map((n) => symbol(n.children[0])),
              views,
              location
            );
          }
          for (const node of layers(tree)) {
            assert(
              !/missing|unresolved/i.test(node.type) &&
                !['Missing Layer', 'Component Failed'].includes(node.text?.content),
              location
            );
            if (node.code) {
              const key = localPath(node.code.file) + '#' + node.code.export;
              assert(components.has(key), location + ' unexpected code component ' + key);
              checkControl(node, location);
            }
            if (node.style.overflow === 'clip') checkTextBounds(node, location);
            // These foreground tokens stay light in dark mode and cannot back a text container.
            if (
              node.type === 'frame' &&
              node.style.fills.some((fill) => /#ui\.(onAction|danger)$/.test(fill.color?.token))
            ) {
              assert(
                ![...layers(node)].some((n) => n.text),
                location + ' foreground used as background in ' + node.symbol
              );
            }
            const id = symbol(node) ?? node.symbol;
            if (!screens.has(id)) continue;
            if (general.has(id)) checkGeneral(node, general.get(id), presets, location + ' ' + id);
            const key = theme + '/' + id;
            if (screens.get(id) === file && node === tree.children[0]) byScreen.set(key, content(node));
            else copies.push({ key, location, value: content(node) });
          }
        });
      }
    }
  }
  const queue = jobs.values();
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (const job of queue) await job();
    })
  );
  assert.equal(byScreen.size, screens.size * 2, 'Incomplete standalone screen renders');
  for (const { key, location, value } of copies) {
    assert(byScreen.get(key) === value, location + ' differs from ' + key);
  }
  console.log('Verified ' + previews.size + ' code component previews.');
  for (const [line, count] of warnings) console.log(count + ' × ' + line);
  console.log('Verified ' + jobs.length + ' renders and ' + copies.length + ' embedded screens.');
}
