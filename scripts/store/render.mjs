/**
 * Renders the store images from elyx/interline/flows/Store.elyx, one set per language.
 * Usage: node scripts/store/render.mjs [store locale ...]   (needs the Elyx CLI and ffmpeg)
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { availableParallelism, tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { images, locales, socialPreview } from './locales.mjs';

const run = promisify(execFile);
const project = path.resolve('elyx/interline');
const only = process.argv.slice(2);
const temporary = await mkdtemp(path.join(tmpdir(), 'interline-render-'));
const jobs = Object.entries(locales)
  .filter(([locale]) => !only.length || only.includes(locale))
  .flatMap(([locale, { context }]) => images.map((image) => ({ folder: `chrome/${locale}`, context, ...image })));
if (!only.length || only.includes('global'))
  jobs.push({ folder: 'github', context: locales.global.context, ...socialPreview });

async function render({ folder: name, context, layer, file }) {
  const png = path.join(temporary, `${name.replace('/', '-')}-${layer}.png`);
  const language = context ? ['--context', `lang=${context}`] : [];
  await run('elyx', ['render', 'flows/Store.elyx', '--ref', layer, ...language, '--no-annotations', '-o', png], {
    cwd: project,
  });
  const folder = path.resolve('assets/store', name);
  await mkdir(folder, { recursive: true });
  // Stores accept JPEG or PNG without transparency. JPEG keeps the photographs small.
  await run('ffmpeg', ['-v', 'error', '-y', '-i', png, '-pix_fmt', 'yuvj444p', '-q:v', '2', path.join(folder, file)]);
}

try {
  const workers = Math.min(4, availableParallelism());
  await Promise.all(
    Array.from({ length: workers }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) await render(job);
    })
  );
} finally {
  await rm(temporary, { recursive: true, force: true });
}
