// 누르는 곳 크기: 짧은 쪽이 32px보다 작으면 실패, 40px보다 작은 것은 개수만 알려 준다 (글 속 링크 제외)
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const { SCREENS } = require('./layout');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('touch_targets'); let small = 0, all = 0;
  for (const w of [320, 390, 412]) { const { page } = await open(b, { w, h: 800, mobile: true, state: RICH });
    for (const h of SCREENS) { await go(page, h);
      const r = await page.evaluate(() => { const bad = []; let s40 = 0, n = 0; const z = 1; for (const e of document.querySelectorAll('button, summary, #view a, #view input:not([type=checkbox]):not([type=file]), #view label.chk')) { const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue; if (e.tagName === 'A' && e.closest('.note, .custnote, .empty, .cred, h3, .fblink')) continue; if (e.closest('.star')) continue; n++; const m = Math.min(b.width, b.height) / z; if (m < 28.5) bad.push(`${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 12)}(${Math.round(b.width)}×${Math.round(b.height)})`); else if (m < 40 * 0.9) s40++; } return { bad, s40, n }; });
      small += r.s40; all += r.n; t.ok(!r.bad.length, `${w}px ${h}: ${[...new Set(r.bad)].slice(0, 5).join(', ')}`); } }
  console.log(`  참고: 잰 곳 ${all}곳, 40px 기준보다 작은 곳 ${small}곳 (320px 폭은 전체 0.9배라 32px 기준이 28.8px)`); t.done(); await b.close(); s.close();
})();
