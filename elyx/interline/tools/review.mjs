// Optional full render pass for baseline reviews. The CLI resolves one context per invocation.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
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
    [...layers(screen)].slice(1).map((n) => [n.type, n.symbol, symbol(n), n.children.length, n.hidden, n.text?.content])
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
  const expected = [...presets.map((id) => id + 'Sample'), 'kaiPreview', 'inheritPreview'].map((id) =>
    prefix ? prefix + id[0].toUpperCase() + id.slice(1) : id
  );
  assert.deepEqual(samples.map(symbol), expected, location + ' appearance choices');
  for (const sample of samples) {
    assert(!sample.hidden && sample.children.length, location + ' empty ' + symbol(sample));
    for (const layer of layers(sample)) checkTextBounds(layer, location);
  }
  const download = nodes.find((n) => n.symbol === 'downloadModel');
  assert.equal(download?.children[0]?.text?.content, prefix === 'english' ? 'Download model' : '下载模型', location);
}

export async function review({ root, designs, screens, modes, presets }) {
  const output = await mkdtemp(join(tmpdir(), 'interline-elyx-'));
  console.log('Rendering to ' + output);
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
          const cli = async (...command) => {
            const { stdout, stderr } = await run('elyx', [...command, ...args], {
              cwd: root,
              maxBuffer: 128 * 1024 * 1024,
            });
            assert(!stderr.trim(), location + ' ' + stderr);
            return stdout;
          };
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
            assert(!/missing|unresolved/i.test(node.type) && node.text?.content !== 'Missing Layer', location);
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
  console.log('Verified ' + jobs.length + ' renders and ' + copies.length + ' embedded screens.');
}
