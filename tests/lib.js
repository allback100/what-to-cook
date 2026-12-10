const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.env.APP_DIR || path.resolve(__dirname, '..');
const MIME = { '.html':'text/html; charset=utf-8', '.json':'application/json', '.webp':'image/webp' };
function serve(port = 8765) {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  });
  return new Promise(ok => s.listen(port, () => ok(s)));
}
async function open(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w || 390, height: opts.h || 800 }, deviceScaleFactor: 1, isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  if (opts.state) await page.addInitScript(s => localStorage.setItem('naengteol-v1', s), JSON.stringify(opts.state));
  await page.goto('http://localhost:8765/index.html' + (opts.hash || ''));
  await page.waitForSelector('#view *', { timeout: 10000 });
  return { ctx, page, errs };
}
function reporter(name) {
  const r = { name, pass: 0, fail: 0, notes: [] };
  r.ok = (cond, msg) => { if (cond) r.pass++; else { r.fail++; r.notes.push('FAIL ' + msg); } };
  r.done = () => { console.log(`[${name}] 통과 ${r.pass} / 실패 ${r.fail}`); r.notes.slice(0, 40).forEach(n => console.log('  ' + n)); if (r.pass + r.fail === 0) { console.log('  결과 비어 있음 → 통과로 치지 않음'); process.exitCode = 1; } else if (r.fail) process.exitCode = 1; };
  return r;
}
module.exports = { serve, open, reporter, chromium };
