// screenshot.mjs — take the four dossier screenshots with headless
// Chrome over CDP. Serves game/ on localhost, loads each shots.json URL
// (deterministic ?shot= staging), waits for window.__shotReady, and
// saves a 1280x720 JPEG into screenshots/. Usage: node screenshot.mjs
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, statSync, existsSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const GAME = join(ROOT, 'game');
const only = process.argv.slice(2);
const SHOTS = JSON.parse(readFileSync(join(ROOT, 'shots.json'), 'utf8'))
  .filter((s) => only.length === 0 || only.includes(s.name));
const PORT = 8141;
const CDP_PORT = 9241;

function findHeadlessShell() {
  const cache = join(process.env.HOME, '.cache/ms-playwright');
  if (existsSync(cache)) {
    for (const entry of readdirSync(cache).sort().reverse()) {
      if (!entry.startsWith('chromium_headless_shell')) continue;
      const candidate = join(cache, entry, 'chrome-headless-shell-linux64/chrome-headless-shell');
      if (existsSync(candidate)) return candidate;
    }
    for (const entry of readdirSync(cache).sort().reverse()) {
      if (!entry.startsWith('chromium-')) continue;
      const candidate = join(cache, entry, 'chrome-linux/chrome');
      if (existsSync(candidate)) return candidate;
    }
  }
  return 'chromium';
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(GAME, path === '/' ? 'index.html' : path);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const chrome = spawn(findHeadlessShell(), [
  '--headless', '--no-sandbox', '--disable-dev-shm-usage',
  `--remote-debugging-port=${CDP_PORT}`,
  '--window-size=1280,720',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(path) {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}${path}`);
      if (res.ok) return await res.json();
    } catch { /* not up yet */ }
    await sleep(200);
  }
  throw new Error(`CDP did not answer ${path}`);
}

const targets = await getJson('/json/list');
const page = targets.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');

const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let nextId = 1;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push('exception: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || ''));
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push('console.error: ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    consoleErrors.push('log: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = nextId++;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });

mkdirSync(join(ROOT, 'screenshots'), { recursive: true });
let failed = false;
for (const shot of SHOTS) {
  consoleErrors.length = 0;
  const url = `http://127.0.0.1:${PORT}/index.html${shot.query}`;
  await send('Page.navigate', { url });
  let ready = false;
  for (let i = 0; i < 60; i++) {
    await sleep(500);
    const r = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (r?.result?.value === true) { ready = true; break; }
  }
  if (!ready) {
    console.log(`shot ${shot.name}: TIMEOUT waiting for __shotReady`);
    failed = true;
    continue;
  }
  await sleep(250);
  const shotRes = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
  const file = join(ROOT, 'screenshots', shot.name);
  writeFileSync(file, Buffer.from(shotRes.data, 'base64'));
  const size = statSync(file).size;
  console.log(`shot ${shot.name}: ${(size / 1024).toFixed(1)} KiB ${size > 262144 ? 'TOO BIG' : 'ok'} errors=${consoleErrors.length}`);
  for (const e of consoleErrors) console.log('  ' + e);
  if (size > 262144 || consoleErrors.length > 0) failed = true;
}

ws.close();
chrome.kill();
server.close();
process.exit(failed ? 1 : 0);
