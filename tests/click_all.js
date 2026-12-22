// 모든 버튼 누르기: 화면마다 버튼·접기·체크칸을 하나씩, 매번 같은 상태에서 새로 시작해 누르고 오류·빈 화면·가로 넘침을 본다
// 사용: PART=0/4 node click_all.js (나눠서 동시에 돌리기)
const { serve, open, reporter, chromium, realErr, RICH } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('click_all');
  const { page, errs } = await open(b, { w: 390, h: 800, mobile: true, state: RICH });
  const [part, of] = (process.env.PART || '0/1').split('/').map(Number);
  await page.evaluate(() => loadExt()); 
  const all = await page.evaluate(() => ['home','ingredients','expiry','recipes','search','course','ramen','shop','mine','plan','meal','settings', ...RECIPES.map(r => 'recipe-' + r.id), ...RAMEN.map(r => 'ramen-' + r.id), ...EXT.filter((x, i) => i % 23 === 0).map(x => 'ext-' + x.s)]);
  let clicks = 0;
  for (const h of all.filter((_, i) => i % of === part)) {
    const n = errs.length;
    const r = await page.evaluate(async ([h, st]) => {
      const tick = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }), bad = [];
      const wait = async want => { for (let i = 0; i < 400 && lastHash.replace('#', '') !== want; i++) await tick(); };
      const reset = async () => { document.querySelectorAll('#xm,#expAsk').forEach(x => x.remove()); if (COOK) closeCook(true); TIMERS = []; whoPop = ''; recTab = ''; recCat = ''; extType = 'all'; extCat = null; extShown = 12; randName = null; COURSE = null; pickI = 0; findQ = ''; findCat = ''; resetAsk = false; mealTab = 'all'; ramenTab = 'p'; ingTab = null; shopQ = null; shopBuyOpen = false; shopRow = ''; spinning = false; state = clean(st); hideToast(); if (HASH() !== h) { location.hash = h; await wait(h); } route(); };
      const list = () => [...document.querySelectorAll('#view button, #view summary, #view input[type=checkbox], #barIn button, #topnav button, .top button')].filter(e => !e.disabled);
      await reset(); const N = list().length; let k = 0;
      // 재료 타일처럼 모양이 같은 것은 화면당 12개까지만
      const seen = {}; const idx = list().map((e, i) => { const key = Object.keys(e.dataset).sort().join() + '|' + e.className; seen[key] = (seen[key] || 0) + 1; return seen[key] <= 12 ? i : -1; }).filter(i => i >= 0);
      for (const i of idx) { await reset(); const e = list()[i]; if (!e) { bad.push(`${i}번 버튼이 다시 그린 뒤 사라짐`); continue; }
        const name = (e.getAttribute('aria-label') || e.textContent || e.id).trim().replace(/\s+/g, ' ').slice(0, 24);
        try { e.click(); await tick(); await tick(); } catch (x) { bad.push(`'${name}' ${x.message}`); }
        if (document.getElementById('view').textContent.trim().length < 20) bad.push(`'${name}' 누른 뒤 화면 빔`);
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`'${name}' 누른 뒤 가로 넘침`);
        k++; }
      await reset(); return { N, k, bad };
    }, [h, RICH]);
    clicks += r.k; t.ok(r.k > 5, `${h}: 버튼이 거의 없음 (${r.k})`); t.ok(!r.bad.length, `${h}: ${r.bad.slice(0, 3).join(' | ')}`);
    const e = realErr(errs.slice(n)); t.ok(!e.length, `${h} 오류: ${e.slice(0, 2).join(' | ')}`);
  }
  console.log('  참고: 누른 횟수', clicks); t.done(); await b.close(); s.close();
})();
