// 글자 대비: 밝은·어두운 화면에서 화면마다 버튼을 눌러 가며 글자와 바탕의 밝기 차이를 잰다 (흰 바탕에 흰 글씨 같은 것을 잡음)
// 기준: 보통 글자 4.0, 큰 글자(24px 이상, 또는 굵은 18.7px 이상) 3.0, 일부러 흐리게 한 글자 2.0. 꺼진 버튼과 사진 위 글자는 뺀다
// 사용: THEME=dark node contrast.js  (안 적으면 둘 다)
const { serve, open, reporter, chromium, RICH } = require('./lib');
const SCAN = () => {
  const num = c => { const m = c.match(/[\d.]+/g).map(Number), k = /^color\(srgb/.test(c) ? 255 : 1; return [m[0] * k, m[1] * k, m[2] * k, m[3] === undefined ? 1 : m[3]]; };
  const mix = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const f = [0, 1, 2].map(i => { const v = c[i] / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  const memo = new Map();
  const back = e => {   // 글자 뒤에 실제로 깔린 색과 흐림. 사진이 깔렸으면 null
    if (!e) return { bg: [255, 255, 255, 1], op: 1 };
    if (memo.has(e)) return memo.get(e);
    const s = getComputedStyle(e), c = num(s.backgroundColor), img = s.backgroundImage !== 'none' && !/data:image\/webp/.test(s.backgroundImage);
    let r = c[3] === 1 && !img ? { bg: c, op: 1 } : back(e.parentElement);
    if (img) r = null; else if (r) { const up = c[3] === 1 ? (back(e.parentElement) || { op: 1 }) : r; r = { bg: c[3] > 0 ? mix(c, r.bg) : r.bg, op: up.op * +s.opacity }; }
    memo.set(e, r); return r;
  };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), out = []; let n, seen = 0;
  while ((n = w.nextNode())) {
    const t = n.nodeValue.trim(); if (!/[0-9A-Za-z가-힣]/.test(t)) continue;
    const e = n.parentElement; if (!e || e.closest('svg,script,style,noscript,:disabled,[aria-disabled="true"]')) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden') continue;
    const b = back(e); if (!b || !b.op) continue; seen++;
    const f = num(s.color), x = lum(mix([f[0], f[1], f[2], f[3] * b.op], b.bg)), y = lum(b.bg), cr = (Math.max(x, y) + .05) / (Math.min(x, y) + .05), px = parseFloat(s.fontSize);
    const need = b.op < 1 ? 2 : px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4;
    out.push({ cr: Math.round(cr * 100) / 100, need, t: t.slice(0, 16), k: (e.className || e.tagName) + ' < ' + (e.parentElement.className || e.parentElement.tagName) });
  }
  return { seen, bad: out.filter(o => o.cr < o.need), soft: out.filter(o => o.need === 4 && o.cr < 4.5 && o.cr >= 4).map(o => o.k) };
};
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('contrast ' + (process.env.THEME || 'dark+light'));
  const cook = { ...RICH }, fresh = {};   // 쓰던 사람, 처음 켠 사람
  for (const theme of (process.env.THEME || 'dark,light').split(',')) {
    let texts = 0, clicks = 0; const soft = new Set();
    for (const [who, st, screens] of [['쓰던 사람', cook, ['home', 'ingredients', 'expiry', 'recipes', 'search', 'course', 'ramen', 'ramen-shin', 'shop', 'mine', 'plan', 'meal', 'settings', 'recipe-1', 'ext-28']], ['처음 켠 사람', fresh, ['home', 'ingredients', 'recipes', 'shop', 'mine', 'plan', 'meal']]]) {
      const { page, ctx } = await open(b, { w: 390, h: 844, mobile: true, state: { ...st, theme } });
      await page.evaluate(() => loadExt());
      for (const h of screens) {
        const r = await page.evaluate(async ([h, st, src]) => {
          const scan = eval('(' + src + ')'), bad = {}, soft = {}; let texts = 0, clicks = 0;
          const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
          const look = at => { const r = scan(); texts += r.seen; r.soft.forEach(k => soft[k] = 1); r.bad.forEach(x => { if (!bad[x.k] || bad[x.k].cr > x.cr) bad[x.k] = { ...x, at }; }); };
          const reset = async () => { document.querySelectorAll('#xm,#expAsk').forEach(x => x.remove()); if (COOK) closeCook(true); TIMERS = []; whoPop = ''; findQ = ''; findCat = ''; spinning = false; state = clean(st); hideToast(); location.hash = h; for (let i = 0; i < 400 && lastHash.replace('#', '') !== h; i++) await tick(); route(); };
          const list = () => [...document.querySelectorAll('#view button, #view summary, .top button')].filter(e => !e.disabled);
          await reset(); look('처음');
          document.querySelectorAll('#view details').forEach(d => d.open = true); look('접힌 것 펼침');
          const seen = {}, idx = list().map((e, i) => { const k = Object.keys(e.dataset).sort().join() + '|' + e.className; seen[k] = (seen[k] || 0) + 1; return seen[k] <= 2 ? i : -1; }).filter(i => i >= 0);   // 모양이 같은 버튼은 2개까지
          for (const i of idx) {
            await reset(); const e = list()[i]; if (!e) continue; const name = (e.getAttribute('aria-label') || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 14);
            e.click(); await tick(); await tick(); clicks++; look(name);
            if (COOK) for (const sel of [/전체 단계/, /재료 보기/]) { const c = [...document.querySelectorAll('.ck-tabs button')].find(x => sel.test(x.textContent)); if (c) { c.click(); await tick(); clicks++; look('요리 모드 ' + c.textContent.trim()); } }
          }
          await reset(); return { texts, clicks, bad: Object.values(bad), soft: Object.keys(soft) };
        }, [h, { ...st, theme }, SCAN.toString()]);
        texts += r.texts; clicks += r.clicks; r.soft.forEach(k => soft.add(k));
        t.ok(r.texts > 20 && !r.bad.length, `${theme} ${who} ${h}: 글자 ${r.texts}개 중 ${r.bad.slice(0, 4).map(x => `${x.cr}(기준 ${x.need}) '${x.t}' [${x.k}] ← ${x.at}`).join(' / ')}`);
      }
      await ctx.close();
    }
    console.log(`  참고: ${theme} 누른 횟수 ${clicks}, 잰 글자 ${texts}, 4.0~4.5 사이 ${soft.size}종류`);
  }
  t.done(); await b.close(); s.close();
})();
