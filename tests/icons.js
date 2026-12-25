// 화면 아이콘: 쓰는 이름이 모두 그림에 있는지, 파일이 열리는지, ?v= 값이 파일과 맞는지
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('icons'), dir = process.env.APP_DIR || path.join(__dirname, '..'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const f of ['ui.webp', 'mascot.webp', 'ing.webp']) { const v = (html.match(new RegExp(f.replace('.', '\\.') + '\\?v=([0-9a-f]+)')) || [])[1], buf = fs.readFileSync(path.join(dir, f)); t.ok(v && ['sha256', 'md5', 'sha1'].some(a => crypto.createHash(a).update(buf).digest('hex').startsWith(v)), `${f}의 ?v=가 파일과 다름 (${v})`); }
  const { page } = await open(b, { w: 390, h: 844, mobile: true, state: RICH });
  const r = await page.evaluate(async src => {
    const used = [...src.matchAll(/\bui\("([a-z]+)"/g)].map(m => m[1]).concat(EXT_CATS.map(c => c[1]), G_UI, typeof R_UI === 'undefined' ? [] : Object.values(R_UI));
    const load = u => new Promise(o => { const i = new Image(); i.onload = () => o([i.naturalWidth, i.naturalHeight]); i.onerror = () => o(null); i.src = u; });
    return { used: used.length, bad: used.filter(k => !UI_N.includes(k)), spare: UI_N.filter(k => !used.includes(k) && !src.includes(`"${k}", "`)), groups: GROUPS.length === G_UI.length, ramen: typeof R_UI !== 'undefined' && Object.keys(RSTYLE).every(k => UI_N.includes(R_UI[k])) && new Set(Object.values(R_UI)).size === Object.keys(RSTYLE).length, ui: await load('ui.webp'), mas: await load('mascot.webp'), n: UI_N.length };
  }, html);
  t.ok(r.used > 30 && !r.bad.length, `그림에 없는 이름: ${r.bad}`); t.ok(!r.spare.length, `안 쓰는 그림: ${r.spare}`); t.ok(r.groups, '재료 분류와 그림 수가 같음'); t.ok(r.ramen, '라면 종류마다 다른 그림');
  t.ok(r.ui && r.ui[0] === 768 && r.ui[1] === Math.ceil(r.n / 6) * 128, `아이콘 그림 크기 ${r.ui}`); t.ok(r.mas, '캐릭터 그림이 열림');
  for (const [st, h, sel] of [[{ sel: [] }, '#course', '.mascot'], [{ sel: [] }, '#expiry', '.mascot'], [{ sel: [] }, '#shop', '.empty .ui'], [RICH, '#home', '.hstat .ui']]) { const { page: p } = await open(b, { w: 390, h: 844, mobile: true, state: st }); await go(p, h); await p.waitForTimeout(200); t.ok(await p.evaluate(q => { const e = document.querySelector('#view ' + q); return !!e && e.getBoundingClientRect().width > 20; }, sel), `${h}에 ${sel}가 보임`); }
  // 라면 그림: 목록·상세에 한 번씩, 읽어 주지 않음, 좁거나 글자가 크면 목록 그림을 숨김, 그림 파일이 없어도 이름과 버튼은 그대로
  for (const [w, fs, show] of [[390, 0, true], [360, 0, true], [320, 2, false], [360, 2, false]]) { const { page: p, ctx } = await open(b, { w, h: 844, mobile: true, state: { ...RICH, fs, rfav: ['shin', 'chapaguri'] } }); await go(p, '#ramen');
    const q = await p.evaluate(() => { const c = [...document.querySelectorAll('.rcard .rtop')]; return { n: c.length, vis: c.filter(x => { const u = x.querySelector('.ui'); return u && u.offsetWidth > 25; }).length, one: c.every(x => x.querySelectorAll('.ui').length === 1 && x.querySelector('.ui').getAttribute('aria-hidden') === 'true'), over: c.filter(x => x.scrollWidth > x.clientWidth + 1).length, wrap: c.filter(x => { const e = x.querySelector('b'), r = document.createRange(); r.selectNodeContents(e); const y = [...r.getClientRects()].map(z => Math.round(z.top)); return new Set(y).size > 2; }).length, chips: document.querySelectorAll('.mchips .ui').length }; });
    t.ok(q.n > 5 && (show ? q.vis === q.n : !q.vis) && q.one && !q.over && !q.wrap && !q.chips, `라면 목록 ${w}px 글자 ${fs}: ${JSON.stringify(q)}`);
    await go(p, '#ramen-shin'); t.ok(await p.evaluate(() => document.querySelectorAll('.titlerow .ui').length === 1 && document.querySelector('.titlerow').scrollWidth <= document.querySelector('.titlerow').clientWidth + 1), `라면 상세 ${w}px 글자 ${fs}`); await ctx.close(); }
  { const { page: p, ctx } = await open(b, { w: 390, h: 844, mobile: true, state: RICH }); await p.route('**/ui.webp*', r => r.abort()); await go(p, '#ramen'); t.ok(await p.evaluate(() => [...document.querySelectorAll('.rcard')].every(c => c.innerText.trim().length > 5 && c.offsetHeight > 40)), '그림이 없어도 라면 목록이 보임'); await ctx.close(); }
  t.done(); await b.close(); s.close();
})();
