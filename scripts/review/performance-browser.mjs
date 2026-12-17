/** Real Chromium main-thread/frame-gap probe with a local translation endpoint.
 * Run from the repository root after building:
 * CORE_CHROME_BIN=/path/to/chrome node scripts/review/performance-browser.mjs
 * CORE_EXTENSION_DIR selects an unpacked build, PHASE names the perf-<phase>.json report.
 * Uses an isolated headless profile and a local mock engine. Only visible and
 * nearby units translate. The 400 appended paragraphs measure discovery only.
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import { connect, page } from '../store/cdp.mjs';

const chromeBin = process.env.CORE_CHROME_BIN;
if (!chromeBin) throw new Error('Set CORE_CHROME_BIN to a Chrome for Testing executable.');

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const requests = [];
const server = http.createServer(async (req, res) => {
  if (req.method === 'POST') {
    let raw = '';
    for await (const c of req) raw += c;
    const b = JSON.parse(raw);
    requests.push(b);
    const text = b.messages?.at(-1)?.content || '';
    await delay(500);
    const content = /\[\[[a-f0-9]+#\d+\]\]/.test(text)
      ? text.replace(/(\[\[[a-f0-9]+#\d+\]\])/g, '$1译文：')
      : 'Translated result [' + b.model + '] ' + text;
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (b.stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      if (process.env.PERF_STREAM === '1') {
        for (let i = 0; i < content.length && !res.destroyed; i += 24) {
          res.write(
            'data: ' +
              JSON.stringify({
                id: 'test',
                object: 'chat.completion.chunk',
                created: 1,
                model: b.model,
                choices: [{ index: 0, delta: { content: content.slice(i, i + 24) }, finish_reason: null }],
              }) +
              '\n\n'
          );
          await delay(16);
        }
        res.end(
          'data: ' +
            JSON.stringify({
              id: 'test',
              object: 'chat.completion.chunk',
              created: 1,
              model: b.model,
              choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
            }) +
            '\n\ndata: [DONE]\n\n'
        );
      } else {
        res.end(
          'data: ' +
            JSON.stringify({
              id: 'test',
              object: 'chat.completion.chunk',
              created: 1,
              model: b.model,
              choices: [{ index: 0, delta: { content }, finish_reason: null }],
            }) +
            '\n\ndata: ' +
            JSON.stringify({
              id: 'test',
              object: 'chat.completion.chunk',
              created: 1,
              model: b.model,
              choices: [{ index: 0, delta: {}, finish_reason: 'stop' }],
            }) +
            '\n\ndata: [DONE]\n\n'
        );
      }
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          id: 'test',
          object: 'chat.completion',
          created: 1,
          model: b.model,
          choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        })
      );
    }
    return;
  }
  res.setHeader('Content-Type', 'text/html');
  res.end(
    '<!doctype html><html lang="en"><title>Browser regression</title><style>body{font:20px sans-serif;padding:50px}</style><body></body></html>'
  );
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await mkdir('.cache/core-review', { recursive: true });
const profile = process.cwd() + '/.cache/core-review/profile-' + Date.now();
await mkdir(profile, { recursive: true });
const chrome = spawn(
  chromeBin,
  [
    '--headless=new',
    '--window-size=1280,900',
    '--enable-automation',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    '--no-first-run',
    '--no-default-browser-check',
    '--load-extension=' + (process.env.CORE_EXTENSION_DIR || process.cwd() + '/.output/chrome-mv3'),
    'about:blank',
  ],
  { env: { ...process.env, DISPLAY: process.env.DISPLAY || ':99' }, stdio: 'ignore' }
);
let client;
try {
  let debug;
  for (let i = 0; i < 80; i++) {
    debug = Number((await readFile(profile + '/DevToolsActivePort', 'utf8').catch(() => '')).split('\n')[0]);
    if (debug) break;
    await delay(200);
  }
  client = await connect(
    (await (await fetch('http://127.0.0.1:' + debug + '/json/version')).json()).webSocketDebuggerUrl
  );
  let sw;
  for (let i = 0; i < 50; i++) {
    for (const t of (await client.call('Target.getTargets')).targetInfos.filter((t) => t.type === 'service_worker')) {
      const { sessionId } = await client.call('Target.attachToTarget', { targetId: t.targetId, flatten: true });
      const r = await client.call(
        'Runtime.evaluate',
        { expression: 'chrome.runtime.getManifest().name', returnByValue: true },
        sessionId
      );
      await client.call('Target.detachFromTarget', { sessionId });
      if (r.result.value === 'Interline · 行间') sw = t;
    }
    if (sw) break;
    await delay(200);
  }
  if (!sw) throw new Error('Interline service worker not found. Check CORE_EXTENSION_DIR.');
  const id = new URL(sw.url).hostname;
  const options = await page(
    client,
    (await client.call('Target.createTarget', { url: 'chrome-extension://' + id + '/options.html' })).targetId
  );
  await delay(2000);
  const config = {
    version: 4,
    language: { ui: 'en' },
    providers: [
      {
        id: 'review',
        kind: 'openai-compatible',
        label: 'Local test',
        apiKeys: [],
        model: 'review-v1',
        enabled: true,
        baseURL: 'http://127.0.0.1:' + port + '/v1',
      },
    ],
    translate: {
      defaultProviderId: 'review',
      source: 'auto',
      target: 'zh-CN',
      skipLanguages: [],
      richText: true,
      pageContext: false,
    },
    prompt: { styles: [], siteRules: [] },
    glossary: [],
    inputTranslation: { enabled: true, triggerCount: 3, target: 'en' },
    siteControl: { defaultMode: 'auto', rules: [] },
    appearance: {
      colorScheme: 'light',
      bilingualStyle: 'blend',
      translationFont: 'inherit',
      displayMode: 'bilingual',
      paragraphInterleave: true,
    },
  };
  await options.evaluate('chrome.storage.local.set(' + JSON.stringify({ 'aie-omt:config': config }) + ')');
  await delay(400);
  const tab = await page(client, (await client.call('Target.createTarget', { url: 'about:blank' })).targetId);
  await tab.call('Page.navigate', { url: 'http://127.0.0.1:' + port + '/fixture' });
  await tab.call('Page.bringToFront');
  const seal = "document.querySelector('aie-omt-surface')?.shadowRoot?.querySelector('button[aria-pressed]')";
  for (let i = 0; i < 100 && !(await tab.evaluate(`!!${seal}`)); i++) await delay(100);
  if ((await tab.evaluate(`${seal}?.getAttribute('aria-pressed')`)) !== 'false')
    throw new Error('Expected an idle page translation button before measuring.');

  const results = [];
  await tab.evaluate(`(()=>{
    const main=document.createElement('main');main.id='stress';
    main.innerHTML=Array.from({length:2500},(_,i)=>'<article><h3>Section '+i+'</h3><p>This paragraph explains <strong>important details</strong> about software performance and interactive reading number '+i+'.</p></article>').join('');
    document.body.prepend(main);
  })()`);
  await delay(1000);
  await tab.call('Performance.enable');
  const metrics = async () =>
    Object.fromEntries((await tab.call('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await tab.evaluate(`(()=>{window.perfLong=[];window.perfGaps=[];window.perfStop=false;
    new PerformanceObserver(l=>window.perfLong.push(...l.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask'});
    let last=performance.now();function frame(t){if(window.perfStop)return;window.perfGaps.push(t-last);last=t;requestAnimationFrame(frame);}requestAnimationFrame(frame);
  })()`);
  await delay(1200);
  results.push({ phase: 'idle-control', ...(await tab.evaluate(`({maxFrameGap:Math.max(...window.perfGaps)})`)) });
  await tab.evaluate(
    `(()=>{window.perfLong=[];window.perfGaps=[];const main=document.querySelector('#stress');for(let i=0;i<400;i++){const p=document.createElement('p');p.className='perf-control';p.textContent='Additional dynamic paragraph '+i+' explains performance under incoming updates.';main.append(p);}})()`
  );
  await delay(2000);
  results.push({
    phase: 'dynamic-without-translation',
    ...(await tab.evaluate(`({maxFrameGap:Math.max(...window.perfGaps)})`)),
  });
  await tab.evaluate("document.querySelectorAll('.perf-control').forEach(e=>e.remove())");
  await delay(1000);
  // Focus the seal in keyboard modality, so its first activation translates
  // instead of just revealing the tucked control.
  const key = async (key, windowsVirtualKeyCode) => {
    for (const type of ['keyDown', 'keyUp'])
      await tab.call('Input.dispatchKeyEvent', {
        type,
        key,
        code: key,
        windowsVirtualKeyCode,
        text: type === 'keyDown' && key === 'Enter' ? '\r' : '',
      });
  };
  await key('Tab', 9);
  await tab.evaluate(`${seal}.focus({preventScroll:true})`);
  await tab.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))');
  if (!(await tab.evaluate(`${seal}.matches(':focus-visible')`)))
    throw new Error('Translation button did not receive keyboard focus.');
  await tab.evaluate('window.perfLong=[];window.perfGaps=[]');
  const before = await metrics();
  await key('Enter', 13);
  await delay(6000);
  const after = await metrics();
  const progress = async () => ({
    ...(await tab.evaluate(`({
      walked: document.querySelectorAll('#stress [data-omni-walked]').length,
      translated: document.querySelectorAll('#stress [data-omni-translated][data-omni-state="done"]').length,
      maxFrameGap: Math.max(...window.perfGaps),
      longTasks: window.perfLong,
    })`)),
    requests: requests.length,
  });
  const start = await progress();
  if (start.walked !== 5000 || !start.translated || !start.requests)
    throw new Error('Incomplete discovery or no completed translation during startup: ' + JSON.stringify(start));
  results.push({
    phase: 'start',
    version: await options.evaluate('chrome.runtime.getManifest().version'),
    ...start,
    metrics: Object.fromEntries(
      ['TaskDuration', 'LayoutDuration', 'RecalcStyleDuration', 'LayoutCount', 'RecalcStyleCount'].map((k) => [
        k,
        after[k] - before[k],
      ])
    ),
  });
  await tab.evaluate(
    `(()=>{window.perfLong=[];window.perfGaps=[];const main=document.querySelector('#stress');for(let i=0;i<400;i++){const p=document.createElement('p');p.textContent='Additional dynamic paragraph '+i+' explains performance under incoming updates.';main.append(p);}})()`
  );
  await delay(4000);
  const dynamic = await progress();
  const added = await tab.evaluate("document.querySelectorAll('#stress > p[data-omni-walked]').length");
  if (added !== 400) throw new Error(`Discovered only ${added} of 400 appended paragraphs.`);
  results.push({ phase: 'dynamic', ...dynamic, added });
  const beforeRewrite = await metrics();
  await tab.evaluate(`(()=>{
    window.perfLong=[];window.perfGaps=[];
    document.querySelectorAll('#stress article p').forEach((p,i)=>{
      if(i<1000)p.firstChild.data='Updated paragraph '+i+' explains ';
    });
  })()`);
  await delay(4000);
  const afterRewrite = await metrics();
  const rewrite = await progress();
  const updated = await tab.evaluate(`[...document.querySelectorAll('#stress article p [data-omni-state="done"]')]
    .filter(node => node.textContent.includes('Updated paragraph')).length`);
  if (rewrite.walked !== 5400 || !updated || rewrite.requests <= dynamic.requests)
    throw new Error('Incomplete discovery or no fresh translation after rewrite: ' + JSON.stringify(rewrite));
  results.push({
    phase: 'rewrite-1000',
    ...rewrite,
    updated,
    metrics: Object.fromEntries(
      ['TaskDuration', 'LayoutDuration', 'RecalcStyleDuration'].map((k) => [k, afterRewrite[k] - beforeRewrite[k]])
    ),
  });
  await tab.evaluate('window.perfStop=true');
  if (results.some((phase) => !Number.isFinite(phase.maxFrameGap))) throw new Error('Missing frame samples.');
  console.log(JSON.stringify(results, null, 2));
  await writeFile(
    '.cache/core-review/perf-' + (process.env.PHASE || 'after') + '.json',
    JSON.stringify(results, null, 2)
  );
} finally {
  if (client) {
    await client.call('Browser.close').catch(() => {});
    client.close();
  }
  chrome.kill();
  server.close();
  if (chrome.exitCode === null)
    await Promise.race([new Promise((resolve) => chrome.once('exit', resolve)), delay(3000)]);
  await rm(profile, { recursive: true, force: true });
}
