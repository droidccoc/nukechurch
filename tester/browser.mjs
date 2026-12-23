// Kleine Fernsteuerung für Chrome, ohne Zusatzpakete (Node ab 22). Benutzt von rundgang.mjs
// Startet einen eigenen Spielserver und einen unsichtbaren Browser mit leerem Profil: Der Spielstand des Nutzers bleibt unberührt.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOME = fileURLToPath(new URL('..', import.meta.url));
const PLACES = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', '/usr/bin/google-chrome', '/usr/bin/chromium'];
export const wait = (ms) => new Promise((f) => setTimeout(f, ms));

/** Eigener Vite-Server ohne Neuladen, damit Änderungen am Code einen laufenden Test nicht stören */
export async function startServer(port) {
  const { createServer } = await import('vite');
  const server = await createServer({ root: HOME, logLevel: 'silent', server: { port, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen(); return { url: `http://127.0.0.1:${server.httpServer.address().port}/`, stop: () => server.close() };
}

export async function startBrowser() {
  const bin = PLACES.find((p) => p && fs.existsSync(p));
  if (!bin) throw new Error('Kein Chrome, Edge, Brave oder Chromium gefunden. Pfad mit CHROME=/pfad/zum/browser angeben.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nukechurch-test-'));
  const args = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--enable-unsafe-swiftshader', 'about:blank'];
  if (process.getuid?.() === 0) args.unshift('--no-sandbox');
  const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((ok, no) => { let all = ''; const t = setTimeout(() => no(new Error('Der Browser startet nicht: ' + all.slice(-300))), 30000); proc.stderr.on('data', (d) => { all += d; const m = all.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } }); proc.on('error', no); });
  const ws = new WebSocket(address); await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Keine Verbindung zum Browser')); });
  let n = 0; const open = new Map(), pages = new Map();
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { const q = open.get(m.id); open.delete(m.id); clearTimeout(q?.t); m.error ? q?.no(new Error(m.error.message)) : q?.ok(m.result); } else pages.get(m.sessionId)?.(m.method, m.params); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++n, t = setTimeout(() => { open.delete(id); no(new Error(method + ' antwortet nicht')); }, 60000); open.set(id, { ok, no, t }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

  /** Neue Seite mit eigenem, leerem Speicher. size = [Breite, Höhe], touch = Handy */
  async function page({ size = [390, 844], touch = true } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId), errors = [];
    pages.set(sessionId, (method, p) => {
      if (method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description?.split('\n').slice(0, 3).join(' ') || p.exceptionDetails.text);
      if (method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push('console.error: ' + p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
      if (method === 'Network.responseReceived' && p.response.status >= 400 && !/favicon|wort\.png/.test(p.response.url)) errors.push(`${p.response.status} ${p.response.url}`);
      if (method === 'Page.javascriptDialogOpening') s('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    });
    await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Network.enable')]);
    await s('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: touch });
    if (touch) await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const ev = async (expression) => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description?.split('\n')[0] || r.exceptionDetails.text); return r.result.value; };
    const P = {
      size, touch, errors,
      /** Führt eine Funktion in der Seite aus, Werte gehen als JSON hinein und hinaus */
      run: (fn, ...a) => ev(`(${fn})(...${JSON.stringify(a)})`),
      async go(url) { await s('Page.navigate', { url }); await wait(300); },
      async until(fn, ms = 20000, ...a) { const end = Date.now() + ms; for (;;) { try { const v = await P.run(fn, ...a); if (v) return v; } catch {} if (Date.now() > end) return null; await wait(120); } },
      async tap(x, y) {
        if (touch) { await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(30); await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        else for (const type of ['mousePressed', 'mouseReleased']) await s('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      },
      /** Wischen: von (x, y) um dx, dy. Beginnt rechts, links liegen oben die Testknöpfe */
      async swipe(dx, dy, x = size[0] * 0.8, y = size[1] * 0.45) {
        const n = 10, at = (i) => ({ x: x + (dx * i) / n, y: y + (dy * i) / n });
        if (touch) { await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at(0)] }); for (let i = 1; i <= n; i++) { await s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at(i)] }); await wait(16); } await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        else { await s('Input.dispatchMouseEvent', { type: 'mousePressed', ...at(0), button: 'left', buttons: 1, clickCount: 1 }); for (let i = 1; i <= n; i++) { await s('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at(i), button: 'left', buttons: 1 }); await wait(16); } await s('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at(n), button: 'left', clickCount: 1 }); }
      },
      async shot(file) { const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(file, Buffer.from(data, 'base64')); },
      async close() { pages.delete(sessionId); await send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}); },
    };
    return P;
  }
  return { page, async stop() { ws.close(); const gone = new Promise((f) => proc.once('exit', f)); proc.kill(); await Promise.race([gone, wait(3000)]); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} /* der Browser räumt manchmal noch auf, der Rest liegt im Temp-Ordner */ } };
}
