// 글자 크기 4단계(작게 3·보통 0·크게 1·아주 크게 2)에서 넘침 검사
const { serve, open, reporter, chromium } = require('./lib'); const { check, SCREENS } = require('./layout');
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('scale_sizes');
  for (const fs of [3, 0, 1, 2]) for (const w of [320, 390]) {
    const { page } = await open(b, { w, h: 800, mobile: true, state: { fs, whoSet: true } });
    for (const h of SCREENS) { await page.evaluate(h => location.hash = h, h); await page.waitForTimeout(120); await check(page, `글자${fs} ${w}px ${h || '#ingredients'}`, t); }
    t.ok((await page.evaluate(() => document.documentElement.getAttribute('data-fs'))) == String(fs), `data-fs=${fs} 적용`);
  }
  t.done(); await b.close(); s.close();
})();
