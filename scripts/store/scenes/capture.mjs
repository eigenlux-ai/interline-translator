/**
 * Runs the built extension headless on the fictional pages and saves what it renders.
 * A local adapter answers with the reviewed translations in copy.mjs, so captures never call a real engine.
 * Usage: node scripts/store/scenes/capture.mjs <output directory> [locale ...]
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { connect, page } from '../cdp.mjs';
import { scenes } from './copy.mjs';
import * as pages from './pages.mjs';

const [out, ...only] = process.argv.slice(2);
const chromePath = process.env.CHROME_FOR_TESTING;
if (!out || !chromePath)
  throw new Error('Pass an output directory and set CHROME_FOR_TESTING to a Chrome for Testing binary');
await mkdir(out, { recursive: true });
const size = { width: 760, height: 380, deviceScaleFactor: 2, mobile: false };
const extension = path.resolve('.output/chrome-mv3');
const profile = mkdtempSync(path.join(tmpdir(), 'interline-store-'));
const scene = readFileSync('assets/store/chrome/source/subtitle-scene.png');
const clip = path.join(profile, 'scene.webm');
execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=64x36:r=5:d=60', '-c:v', 'libvpx', clip]);
const clipBytes = readFileSync(clip);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let s = scenes.global;
const unknown = [];
const known = () => [s.article.title, ...s.article.paragraphs, s.guide.phrase, s.social.draft, s.video.cue];
const plain = (text) => text.replace(/<[^>]+>/g, '').trim();
function translate(text) {
  const pair = known().find(([from]) => plain(text).includes(from));
  if (!pair) unknown.push(text);
  return pair?.[1] ?? text;
}
const server = http.createServer(async (req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();
  if (req.method !== 'POST') {
    if (req.url === '/scene.png') return res.writeHead(200, { 'Content-Type': 'image/png' }).end(scene);
    const render = pages[req.url.slice(1).split('?')[0]];
    if (!render) return res.writeHead(404).end();
    return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(render(s));
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const body = JSON.parse(raw);
  const content = body.messages.at(-1).content;
  const user = typeof content === 'string' ? content : content.map((part) => part.text).join('');
  const parts = user.split(/(\[\[[0-9a-f]+#\d+\]\])/);
  const answer =
    parts.length > 1
      ? parts
          .slice(1)
          .map((part) => (part.startsWith('[[') ? part : '\n' + translate(part) + '\n'))
          .join('')
      : translate(user);
  const event = (delta, finish_reason) =>
    `data: ${JSON.stringify({ id: 'c', object: 'chat.completion.chunk', created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
  if (body.stream)
    return res
      .writeHead(200, { ...cors, 'Content-Type': 'text/event-stream' })
      .end(event({ content: answer }, null) + event({}, 'stop') + 'data: [DONE]\n\n');
  res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }).end(
    JSON.stringify({
      id: 'c',
      object: 'chat.completion',
      created: 1,
      model: body.model,
      choices: [{ index: 0, message: { role: 'assistant', content: answer }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    })
  );
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const host = `http://127.0.0.1:${server.address().port}`;
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--use-mock-keychain',
    `--disable-extensions-except=${extension}`,
    `--load-extension=${extension}`,
    '--remote-debugging-port=0',
    '--no-first-run',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] }
);
try {
  const socket = await new Promise((resolve, reject) => {
    let log = '';
    chrome.stderr.on('data', (data) => {
      log += data;
      const match = log.match(/DevTools listening on (ws:\S+)/);
      if (match) resolve(match[1]);
    });
    setTimeout(() => reject(new Error('Chrome did not start')), 25000);
  });
  const client = await connect(socket);
  await sleep(1500);
  const id = [...createHash('sha256').update(extension).digest('hex').slice(0, 32)]
    .map((c) => String.fromCharCode(97 + parseInt(c, 16)))
    .join('');
  const open = async (url) => {
    const { targetId } = await client.call('Target.createTarget', { url: 'about:blank' });
    const tab = await page(client, targetId);
    await tab.call('Emulation.setDeviceMetricsOverride', size);
    await tab.call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await tab.call('Page.bringToFront');
    if (url) await tab.call('Page.navigate', { url });
    return { ...tab, close: () => client.call('Target.closeTarget', { targetId }) };
  };
  const until = async (tab, expression, what) => {
    for (let i = 0; i < 60; i++) {
      if (await tab.evaluate(expression).catch(() => false)) return;
      await sleep(150);
    }
    throw new Error(`Timed out: ${what}`);
  };
  const shoot = async (tab, name) => {
    await tab.evaluate(
      'document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {})))).then(() => 1)'
    );
    await sleep(500);
    const { data } = await tab.call('Page.captureScreenshot', { format: 'webp', quality: 92 });
    await mkdir(path.join(out, path.dirname(name)), { recursive: true });
    writeFileSync(path.join(out, name + '.webp'), Buffer.from(data, 'base64'));
  };
  const click = async (tab, expression) => {
    const [x, y] = await tab.evaluate(
      `(()=>{const r=(${expression}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
    );
    await tab.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    for (const type of ['mousePressed', 'mouseReleased'])
      await tab.call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  };
  const options = await open(`chrome-extension://${id}/options.html`);
  await sleep(1000);
  for (const [locale, copy] of Object.entries(scenes)) {
    if (only.length && !only.includes(locale)) continue;
    s = copy;
    const config = {
      version: 4,
      language: { ui: s.lang },
      providers: [
        {
          id: 'demo',
          kind: 'openai-compatible',
          label: 'Demo',
          apiKeys: ['demo'],
          model: 'demo',
          enabled: true,
          baseURL: host + '/v1',
        },
      ],
      translate: {
        defaultProviderId: 'demo',
        source: 'auto',
        target: s.target,
        skipLanguages: [],
        richText: true,
        pageContext: false,
      },
      prompt: { styles: [], siteRules: [] },
      glossary: [],
      inputTranslation: { enabled: true, triggerCount: 3, target: s.social.target },
      siteControl: { defaultMode: 'manual', rules: [] },
      appearance: {
        colorScheme: 'light',
        bilingualStyle: 'blockquote',
        translationFont: 'inherit',
        displayMode: 'bilingual',
        paragraphInterleave: true,
      },
      cache: { enabled: false, ttlDays: 30, renewOnHit: true },
    };
    await options.evaluate(
      `chrome.storage.local.set(${JSON.stringify({ 'aie-omt:config': config, 'aie-omt:ball-placement': { side: 'right', topRatio: 0.72 } })}).then(() => 1)`
    );
    await sleep(400);
    const surface = `document.querySelector('aie-omt-surface').shadowRoot`;

    const article = await open(`${host}/article`);
    await until(
      article,
      `!!document.querySelector('aie-omt-surface')?.shadowRoot?.querySelector('button[aria-pressed]')`,
      'floating control'
    );
    await article.evaluate(`${surface}.querySelector('button[aria-pressed]').focus()`);
    await sleep(300);
    await click(article, `${surface}.querySelector('button[aria-pressed]')`);
    await until(
      article,
      `document.body.innerText.includes(${JSON.stringify(s.article.paragraphs[2][1])})`,
      'page translation'
    );
    await article.evaluate(`${surface}.activeElement?.blur()`);
    await article.call('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 20 });
    await shoot(article, `${locale}/article`);
    await article.close();

    const guide = await open(`${host}/guide`);
    await until(guide, `!!document.querySelector('aie-omt-surface')`, 'surface');
    await sleep(500);
    const box = await guide.evaluate(
      `(()=>{const r=document.createRange();r.selectNodeContents(phrase);const b=[...r.getClientRects()];return [b[0].left+1,b[0].top+8,b.at(-1).right-1,b.at(-1).bottom-8]})()`
    );
    await guide.call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: box[0],
      y: box[1],
      button: 'left',
      clickCount: 1,
    });
    await guide.call('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: box[2],
      y: box[3],
      button: 'left',
      buttons: 1,
    });
    await guide.call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: box[2],
      y: box[3],
      button: 'left',
      clickCount: 1,
    });
    await sleep(700);
    await click(
      guide,
      `[...${surface}.querySelectorAll('button')].find((b) => !b.ariaPressed && b.getBoundingClientRect().left < 690)`
    );
    await until(guide, `${surface}.textContent.includes(${JSON.stringify(s.guide.phrase[1])})`, 'selection card');
    await shoot(guide, `${locale}/selection`);
    await guide.close();

    const reply = await open(`${host}/reply`);
    await sleep(800);
    await click(reply, 'draft');
    await sleep(700); // a person does not type in the same instant
    await reply.call('Input.insertText', { text: s.social.draft[0] });
    for (let i = 0; i < 3; i++)
      for (const type of ['keyDown', 'keyUp'])
        await reply.call('Input.dispatchKeyEvent', {
          type,
          key: ' ',
          code: 'Space',
          windowsVirtualKeyCode: 32,
          ...(type === 'keyDown' ? { text: ' ' } : {}),
        });
    await until(reply, `draft.innerText.includes(${JSON.stringify(s.social.draft[1])})`, 'draft translation');
    await shoot(reply, `${locale}/reply`);
    await reply.close();

    const video = await open();
    await video.call('Fetch.enable', { patterns: [{ urlPattern: '*://*.youtube.com/*' }] });
    const serve = client.onEvent('Fetch.requestPaused', async ({ requestId, request }) => {
      const url = new URL(request.url);
      const [type, body] =
        url.pathname === '/watch'
          ? ['text/html; charset=utf-8', pages.video(s)]
          : url.pathname === '/api/timedtext'
            ? ['application/json', pages.timedText(s)]
            : url.pathname === '/scene.png'
              ? ['image/png', scene]
              : url.pathname === '/scene.webm'
                ? ['video/webm', clipBytes]
                : ['text/plain', ''];
      await video.call('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: [
          { name: 'Content-Type', value: type },
          { name: 'Accept-Ranges', value: 'none' },
        ],
        body: Buffer.from(body).toString('base64'),
      });
    });
    await video.call('Page.navigate', { url: 'https://www.youtube.com/watch?v=interline01' });
    const tools = `document.querySelector('[data-video-subtitles]').shadowRoot`;
    await until(
      video,
      `!!document.querySelector('[data-video-subtitles]')?.shadowRoot?.querySelector('button')`,
      'subtitle controls'
    );
    await click(video, `${tools}.querySelector('button')`);
    await until(video, `${tools}.textContent.includes(${JSON.stringify(s.video.cue[1])})`, 'subtitles').catch(
      async (error) => console.log(error.message, await video.evaluate(`${tools}.textContent.slice(0,300)`))
    );
    await shoot(video, `${locale}/video`);
    serve();
    await video.close();
    const settings = await open();
    await settings.call('Emulation.setDeviceMetricsOverride', { ...size, width: 1000, height: 500 });
    const engines = [
      { id: 'google-free', kind: 'google-mt', label: 'Google Translate', apiKeys: [], model: '', enabled: true },
      ...[
        ['openai', 'OpenAI'],
        ['anthropic', 'Anthropic'],
        ['google', 'Google Gemini'],
        ['openrouter', 'OpenRouter'],
      ].map(([kind, label]) => ({ id: kind, kind, label, apiKeys: ['sample'], model: '', enabled: true })),
    ];
    const shown = {
      ...config,
      providers: engines,
      translate: { ...config.translate, defaultProviderId: 'google-free' },
    };
    await options.evaluate(`chrome.storage.local.set(${JSON.stringify({ 'aie-omt:config': shown })}).then(() => 1)`);
    await settings.call('Page.navigate', { url: `chrome-extension://${id}/options.html` });
    await until(settings, `document.querySelectorAll('nav button').length > 1`, 'settings');
    const { options_nav_providers: label } = JSON.parse(readFileSync(`messages/${s.lang}.json`, 'utf8'));
    await settings.evaluate(
      `[...document.querySelectorAll('nav button')].find((b) => b.textContent.includes(${JSON.stringify(label)})).click()`
    );
    await shoot(settings, `${locale}/engines`);
    await settings.close();
    console.log(`Captured ${locale}`);
  }
  if (unknown.length) console.log('No sample translation for:', unknown);
  client.close();
} finally {
  chrome.kill();
  server.close();
  await sleep(500);
  if (existsSync(profile)) rmSync(profile, { recursive: true, force: true });
}
