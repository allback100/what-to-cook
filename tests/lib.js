const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = process.env.APP_DIR || path.resolve(__dirname, '..');
const MIME = { '.html':'text/html; charset=utf-8', '.json':'application/json', '.webp':'image/webp' };
const PORT = +process.env.PORT || 8765;   // 여러 검사를 동시에 돌릴 때 서로 다른 포트를 준다
function serve(port = PORT) {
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
  if (!opts.net) await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());   // 바깥 사진·글꼴은 막고 앱만 검사 (빠르고 결과가 일정함)
  const page = await ctx.newPage();
  const errs = []; page.setDefaultTimeout(opts.timeout || 30000);
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  if (opts.state) await page.addInitScript(([s, once]) => { if (location.hostname !== 'localhost' || (once && sessionStorage.getItem('seeded'))) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('naengteol-v1', s); }, [JSON.stringify(opts.state), !!opts.once]);   // once: 처음 한 번만 넣는다(다시 열기 검사용)
  await page.goto(`http://localhost:${PORT}/index.html` + (opts.hash || ''));
  await page.waitForSelector('#view *', { timeout: 10000 });
  return { ctx, page, errs };
}
function reporter(name) {
  const r = { name, pass: 0, fail: 0, notes: [] };
  r.ok = (cond, msg) => { if (cond) r.pass++; else { r.fail++; r.notes.push('FAIL ' + msg); } };
  r.done = () => { console.log(`[${name}] 통과 ${r.pass} / 실패 ${r.fail}`); r.notes.slice(0, 40).forEach(n => console.log('  ' + n)); if (r.pass + r.fail === 0) { console.log('  결과 비어 있음 → 통과로 치지 않음'); process.exitCode = 1; } else if (r.fail) process.exitCode = 1; };
  return r;
}
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 25)))));
const go = async (page, h) => { await page.evaluate(h => { location.hash = h || '#home'; }, h); await settle(page); };
const realErr = errs => errs.filter(e => !/ERR_TUNNEL|ERR_CONNECTION|ERR_FAILED|Failed to load resource/.test(e));
// 실제로 쓰던 사람의 상태 (날짜는 오늘 기준)
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const RICH = { whoSet: true, sel: ['계란','양파','대파','김치','두부','밥','콩나물','돼지고기','감자','당근','간장','소금','설탕','고춧가루','식용유','참기름'], custom: ['고래밥','트러플오일소스양념장'], exp: { 콩나물: day(1), 두부: day(3), 돼지고기: day(9) },
  shop: [{ n: '애호박', from: '된장찌개', b: true }, { n: '된장', from: '된장찌개', b: false }, { n: '휴지', from: '', b: false }], fav: ['김치찌개', 'ext:28'], log: { 김치찌개: [day(-20), day(-5)], 계란말이: [day(0)] }, memo: { 김치찌개: '간장은 반만' },
  plan: [['김치찌개'], ['계란말이'], ['된장찌개'], [], [], ['김치볶음밥'], []], meal: [{ n: '김치찌개', p: 1, on: true }, { n: '계란말이', p: 2, on: true }], ramen: ['shin'], rfav: ['jin'], used: [{ n: '두부', d: day(0), k: 1 }] };
module.exports = { PORT, settle, go, realErr, RICH, day, serve, open, reporter, chromium };
