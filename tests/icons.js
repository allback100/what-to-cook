// 화면 아이콘: 쓰는 이름이 모두 그림에 있는지, 파일이 열리는지, ?v= 값이 파일과 맞는지
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('icons'), dir = process.env.APP_DIR || path.join(__dirname, '..'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const f of ['ui.webp', 'mascot.webp', 'ing.webp']) { const v = (html.match(new RegExp(f.replace('.', '\\.') + '\\?v=([0-9a-f]+)')) || [])[1], buf = fs.readFileSync(path.join(dir, f)); t.ok(v && ['sha256', 'md5', 'sha1'].some(a => crypto.createHash(a).update(buf).digest('hex').startsWith(v)), `${f}의 ?v=가 파일과 다름 (${v})`); }
  const { page } = await open(b, { w: 390, h: 844, mobile: true, state: RICH });
  const r = await page.evaluate(async src => {
    const used = [...src.matchAll(/\bui\("([a-z]+)"/g)].map(m => m[1]).concat(EXT_CATS.map(c => c[1]), G_UI);
    const load = u => new Promise(o => { const i = new Image(); i.onload = () => o([i.naturalWidth, i.naturalHeight]); i.onerror = () => o(null); i.src = u; });
    return { used: used.length, bad: used.filter(k => !UI_N.includes(k)), spare: UI_N.filter(k => !used.includes(k) && !src.includes(`"${k}", "`)), groups: GROUPS.length === G_UI.length, ui: await load('ui.webp'), mas: await load('mascot.webp'), n: UI_N.length };
  }, html);
  t.ok(r.used > 30 && !r.bad.length, `그림에 없는 이름: ${r.bad}`); t.ok(!r.spare.length, `안 쓰는 그림: ${r.spare}`); t.ok(r.groups, '재료 분류와 그림 수가 같음');
  t.ok(r.ui && r.ui[0] === 768 && r.ui[1] === Math.ceil(r.n / 6) * 128, `아이콘 그림 크기 ${r.ui}`); t.ok(r.mas, '캐릭터 그림이 열림');
  for (const [st, h, sel] of [[{ sel: [] }, '#course', '.mascot'], [{ sel: [] }, '#expiry', '.mascot'], [{ sel: [] }, '#shop', '.empty .ui'], [RICH, '#home', '.hstat .ui']]) { const { page: p } = await open(b, { w: 390, h: 844, mobile: true, state: st }); await go(p, h); await p.waitForTimeout(200); t.ok(await p.evaluate(q => { const e = document.querySelector('#view ' + q); return !!e && e.getBoundingClientRect().width > 20; }, sel), `${h}에 ${sel}가 보임`); }
  t.done(); await b.close(); s.close();
})();
