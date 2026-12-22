// Draws the pictures in docs/ again. Needs Node and Chrome, nothing to install.
//   node docs/source/draw.js                all pictures, both languages
//   node docs/source/draw.js step1,how      only these
//   node docs/source/draw.js --open         just serve the pages, to look at them in a browser
//   node docs/source/draw.js --letters      after changing a word in the moving pictures (needs pdftocairo)
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const moving = require('./moving.js');

const ROOT = path.resolve(__dirname, '../..');
const OUT = path.join(ROOT, 'docs');
const args = process.argv.slice(2);
const open = args.includes('--open');
const letters = args.includes('--letters');
const only = (args.find((a) => !a.startsWith('--')) || '').split(',').filter(Boolean);
const EACH = ['blocks', 'how', 'route', 'step1', 'byhand', 'step2', 'step3', 'step4', 'phone', 'update', 'share', 'day']; // in both languages
const SHOTS = ['screens', 'screens-dark'];                                                           // real screens, no words
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));

// ---- the repo as a small web site, plus /phone: the phone page filled with the made-up mail
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
function phonePage() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'extension/sample.json'), 'utf8'));
  data.sample = false;
  data.me = 'alex.doe@example.com';
  return fs.readFileSync(path.join(ROOT, 'apps-script/Phone.html'), 'utf8')
    .replace('</head>', '<style>*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}</style></head>')
    .replace('<head>', '<head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600&family=Roboto+Mono:wght@600&display=block">')
    .replace('<?!= payload ?>', `(${JSON.stringify(data)});PAYLOAD.at=Date.now();PAYLOAD.blocks.forEach(function(b){b.items.forEach(function(i){i.ts=Date.now()-i.age*60000})})`);
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/phone') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(phonePage()); return; }
  // The extension stays out of frames, and the pictures show its preview page inside one.
  if (url === '/extension/content.js') { res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' }); res.end(fs.readFileSync(path.join(ROOT, url), 'utf8').replace('window.top !== window || ', '')); return; }
  if (url === '/letters' || url === '/social') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(url === '/letters' ? lettersPage() : `<style>body{margin:0}svg:not(.pip){display:block;width:1280px;height:640px}</style>${moving.hero('en', true)}`); return; }
  const file = path.join(ROOT, url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': (TYPE[path.extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
  fs.createReadStream(file).pipe(res);
});

// ---- Chrome, driven over a pipe
let chrome, seq = 0, buf = '';
const waiting = new Map();
const cdp = (method, params, sessionId) => new Promise((ok, bad) => {
  const id = ++seq;
  waiting.set(id, { ok, bad });
  chrome.stdio[3].write(JSON.stringify({ id, method, params: params || {}, sessionId }) + '\0');
});
function start(profile) {
  chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', '--user-data-dir=' + profile, '--no-first-run', '--hide-scrollbars', '--disable-background-networking', '--force-color-profile=srgb', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  chrome.stdio[4].on('data', (d) => {
    buf += d;
    for (let i; (i = buf.indexOf('\0')) >= 0;) {
      const m = JSON.parse(buf.slice(0, i));
      buf = buf.slice(i + 1);
      const w = waiting.get(m.id);
      if (w) { waiting.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
      else if (m.method === 'Runtime.exceptionThrown') console.log('page error:', m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text);
    }
  });
}

// The same morning in every picture, so the times in the mail do not change.
const CLOCK = `(() => { const Real = Date, fixed = new Real(2026, 11, 21, 11, 12).getTime(), t0 = performance.now();
  const now = () => fixed + performance.now() - t0;
  window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(now()); } static now() { return now(); } }; })()`;

async function draw(base, lang, ids, dir, dark) {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const on = (method, params) => cdp(method, params, sessionId);
  const js = async (expression) => (await on('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  await on('Page.enable');
  await on('Runtime.enable');
  await on('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await on('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] });
  await on('Emulation.setDeviceMetricsOverride', { width: 900, height: 1200, deviceScaleFactor: 2, mobile: false });
  await on('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  await on('Page.navigate', { url: `${base}/docs/source/pictures.html?${lang}&only=${ids.join(',')}` });
  for (const end = Date.now() + 20000; Date.now() < end && (await js('document.title')) !== 'ready';) await new Promise((r) => setTimeout(r, 80));
  if (ids.some((i) => /screens|phone/.test(i))) await new Promise((r) => setTimeout(r, 4500)); // the previews load and settle
  if (ids.some((i) => i.startsWith('screens'))) { // let Pip say its line
    await js("document.querySelectorAll('iframe.desk').forEach((f) => [...f.contentDocument.querySelectorAll('*')].forEach((e) => { const b = e.shadowRoot && e.shadowRoot.querySelector('.pip-btn'); if (b) b.click(); }))");
    await new Promise((r) => setTimeout(r, 900));
  }
  fs.mkdirSync(dir, { recursive: true });
  for (const id of ids) {
    const r = await js(`(() => { const r = document.getElementById(${JSON.stringify(id)}).getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
    const shot = await on('Page.captureScreenshot', { format: 'webp', quality: 92, captureBeyondViewport: true, clip: Object.assign({ scale: 1 }, r) });
    fs.writeFileSync(path.join(dir, id + '.webp'), Buffer.from(shot.data, 'base64'));
  }
  // Text that does not fit its box is a drawing mistake: name it.
  const bad = await js(`[...document.querySelectorAll('.pic .gb,.pic .cap span,.pic h2,.pic h3,.pic .pill,.pic .menu>span,.pic .field,.pic .name')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.closest('.pic').id + ': ' + e.textContent.trim().slice(0, 60))`);
  if (bad.length) console.log(lang, 'does not fit:', bad);
  await cdp('Target.closeTarget', { targetId });
}

// The picture for link previews (GitHub: Settings > Social preview) is the still hero without its round corners.
async function social(base) {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }, sessionId);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false }, sessionId);
  await cdp('Page.enable', {}, sessionId);
  await cdp('Page.navigate', { url: base + '/social' }, sessionId);
  await new Promise((r) => setTimeout(r, 700));
  const shot = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId);
  fs.writeFileSync(path.join(OUT, 'social.png'), Buffer.from(shot.data, 'base64'));
}

// Words to outlines: Chrome sets them in Nunito and prints them, pdftocairo turns the print into shapes.
async function outline(base, dir) {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const js = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sessionId)).result.value;
  await cdp('Page.enable', {}, sessionId);
  await cdp('Page.navigate', { url: base + '/letters' }, sessionId);
  for (const end = Date.now() + 15000; Date.now() < end && (await js('document.title')) !== 'ready';) await new Promise((r) => setTimeout(r, 80));
  const words = moving.phrases(), wide = await js('[...document.querySelectorAll("p")].map((p) => p.getBoundingClientRect().width)');
  const pdf = await cdp('Page.printToPDF', { paperWidth: 24, paperHeight: words.length * 200 / 96 + .1, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 }, sessionId);
  fs.writeFileSync(path.join(dir, 'letters.pdf'), Buffer.from(pdf.data, 'base64'));
  execFileSync('pdftocairo', ['-svg', path.join(dir, 'letters.pdf'), path.join(dir, 'letters.svg')]);
  const svg = fs.readFileSync(path.join(dir, 'letters.svg'), 'utf8'), glyph = {}, out = {};
  for (const m of svg.matchAll(/<g id="(glyph-[\d-]+)">\s*<path d="([^"]*)"/g)) glyph[m[1]] = m[2];
  const px = 96 / 72, n = (v) => +v.toFixed(1);
  for (const m of svg.matchAll(/<use xlink:href="#(glyph-[\d-]+)" x="([\d.-]+)" y="([\d.-]+)"\/>/g)) {
    const i = Math.floor(m[3] * px / 200), key = words[i].join('|');
    const o = out[key] = out[key] || { w: n(wide[i]), base: +m[3], d: '', at: [0, 0] };
    // Relative steps keep the files small.
    for (const [, c, nums] of (glyph[m[1]] || '').matchAll(/([MLCZ])([^MLCZ]*)/g)) {
      const v = (nums.match(/-?[\d.]+/g) || []).map((v, j) => n(j % 2 ? (+v + +m[3] - o.base) * px : (+v + +m[2]) * px - 60));
      if (c === 'Z') { o.d += 'z'; o.at = o.from; continue; }
      o.d += c.toLowerCase() + v.map((x, j) => n(x - o.at[j % 2])).join(' ').replace(/ -/g, '-').replace(/\b0\./g, '.');
      o.at = v.slice(-2);
      if (c === 'M') o.from = o.at;
    }
  }
  for (const k in out) { delete out[k].base; delete out[k].at; delete out[k].from; }
  fs.writeFileSync(path.join(__dirname, 'letters.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('outlined', Object.keys(out).length, 'of', new Set(words.map(String)).size, 'words');
}
const lettersPage = () => '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Nunito:wght@700;800;900&display=block"><style>body{margin:0}p{position:absolute;left:60px;margin:0;font:100px/200px Nunito;white-space:nowrap}</style>'
  + moving.phrases().map(([t, w], i) => `<p style="top:${i * 200}px;font-weight:${w}">${t}</p>`).join('') + '<script>document.fonts.ready.then(() => { document.title = "ready"; })</script>';

server.listen(open ? 8766 : 0, '127.0.0.1', async () => {
  const base = 'http://localhost:' + server.address().port;
  if (open) { console.log(base + '/docs/source/pictures.html?en   or   ?vi'); return; }
  if (!CHROME) { console.log('Chrome not found. Set CHROME to its path.'); process.exit(1); }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'inbox-blocks-'));
  const want = (list) => list.filter((i) => !only.length || only.includes(i));
  const t = Date.now();
  start(profile);
  try {
    if (letters) await outline(base, profile);
    moving.write();
    const jobs = [];
    if (!only.length) jobs.push(social(base));
    if (want(EACH).length) for (const lang of ['en', 'vi']) jobs.push(draw(base, lang, want(EACH), path.join(OUT, lang)));
    for (const id of want(SHOTS)) jobs.push(draw(base, 'en', [id], OUT, id.endsWith('dark')));
    await Promise.all(jobs);
    console.log('drawn in', ((Date.now() - t) / 1000).toFixed(1) + 's');
  } catch (e) { console.log(e.stack); process.exitCode = 1; }
  await Promise.race([cdp('Browser.close').catch(() => 0), new Promise((r) => setTimeout(r, 2000))]);
  if (chrome.exitCode === null) chrome.kill();
  server.close();
  setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* Chrome may still hold it */ } process.exit(); }, 400);
});
