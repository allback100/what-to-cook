// 뽑기: 돌림판이 멈춘 요리와 카드가 같고, 바로 가능한 요리만 나온다
const { serve, open, reporter, chromium, realErr, RICH } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('roulette');
  await Promise.all([0, 1, 2].map(async i => { const { page, errs } = await open(b, { w: [320, 390, 800][i], mobile: i < 2, hash: '#recipes', state: RICH });
    for (let k = 0; k < 2; k++) { const prev = await page.evaluate(() => randName); await page.evaluate(() => { window.__stop = null; const o = new MutationObserver(() => { const e = document.querySelector('.spin.done #wName'); if (e) { window.__stop = e.textContent; o.disconnect(); } }); o.observe(document.body, { subtree: true, childList: true, attributes: true }); });   // 멈춘 표시는 0.9초만 보이므로 놓치지 않게 지켜본다
      await page.click('[data-rand]'); const w = await (await page.waitForFunction(() => window.__stop, null, { timeout: 12000 })).jsonValue(); await page.waitForFunction(p => !spinning && randName && randName !== p, prev, { timeout: 5000 });
      const r = await page.evaluate(() => ({ n: randName, card: document.querySelector('#randBox .card strong').textContent, ok: ranked().ready.some(m => m.r.name === randName) })); t.ok(r.n === w && r.card === w, `멈춘 요리 ${w} / 카드 ${r.card}`); t.ok(r.ok, '바로 가능한 요리'); t.ok(r.n !== prev, '같은 요리가 연속으로 안 나옴'); }
    t.ok(!realErr(errs).length, realErr(errs).join()); }));
  t.done(); await b.close(); s.close();
})();
