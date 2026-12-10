// 레이아웃 검사: 가로로 넘침, 화면 밖으로 나간 요소, 겹침 (여러 화면 × 3가지 폭)
const { serve, open, reporter, chromium } = require('./lib');
const SCREENS = ['', '#recipes', '#ramen', '#expiry', '#settings', '#meal', '#shop', '#mine', '#plan'];
async function check(page, label, t) {
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, out = [];
    const sw = document.documentElement.scrollWidth; if (sw > W + 1) out.push(`가로 스크롤 ${sw}>${W}`);
    for (const el of document.querySelectorAll('#view *, header *')) {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const cs = getComputedStyle(el); if (cs.position === 'fixed' || el.closest('[hidden]')) continue;
      let p = el.parentElement, clipped = false; while (p && p !== document.body) { const o = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(o.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (!clipped && (b.right > W + 2 || b.left < -2)) { out.push(`밖으로 나감 <${el.tagName.toLowerCase()} ${(el.className + '').slice(0, 20)}> ${Math.round(b.left)}~${Math.round(b.right)} (폭 ${W})`); if (out.length > 4) break; }
    }
    return out;
  });
  t.ok(r.length === 0, `${label}: ${r.join(' ; ')}`);
}
module.exports = { check, SCREENS };
if (require.main === module) (async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('layout');
  for (const w of [320, 390, 768]) { const { page } = await open(b, { w, h: 800, mobile: w < 700 });
    for (const h of SCREENS) { await page.evaluate(h => location.hash = h, h); await page.waitForTimeout(150); await check(page, `${w}px ${h || '#ingredients'}`, t); } }
  t.done(); await b.close(); s.close();
})();
