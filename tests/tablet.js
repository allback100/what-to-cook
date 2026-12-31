// 태블릿·폴드 펼침(가로·세로): 넘침·글자 잘림 + 넓은 화면 배치가 켜지는지
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const { check, SCREENS } = require('./layout');
const SIZES = [[673, 841, '폴드 펼침(추정)'], [841, 673, '폴드 펼침 가로'], [768, 1024, '태블릿 세로'], [1024, 768, '태블릿 가로'], [1280, 800, '큰 태블릿 가로'], [800, 360, '휴대폰 가로'], [883, 412, '큰 휴대폰 가로']];
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('tablet');
  await Promise.all([0, 1].map(async k => { for (const [w, h, n] of SIZES.filter((_, i) => i % 2 === k)) for (const fs of [0, 2]) { const { page, ctx } = await open(b, { w, h, mobile: true, state: { ...RICH, fs } });
    if (w >= 841 && h > 600 && !fs) t.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-wide')), `${n} 넓은 배치`);
    for (const x of SCREENS) { await go(page, x); await check(page, `${n} ${w}×${h} 글자${fs} ${x}`, t); } await ctx.close(); } }));
  // 두 칸 화면: 가로로 넓을 때만 나란히, 돌리면 한 칸으로 (순서는 그대로)
  { const { page, ctx } = await open(b, { w: 1280, h: 800, mobile: true, state: RICH });
    const cols = () => page.evaluate(() => { const [a, c] = [...document.querySelectorAll('#view .two>div')].map(e => e.getBoundingClientRect()); return !a || !c ? '칸 없음' : c.left >= a.right && Math.abs(a.top - c.top) < 2 ? 2 : c.top >= a.bottom - 1 ? 1 : '어긋남'; });
    for (const [w, h, want] of [[1280, 800, 2], [1024, 768, 2], [841, 673, 2], [768, 1024, 1], [673, 841, 1], [390, 800, 1]]) { await page.setViewportSize({ width: w, height: h });
      for (const x of ['#recipe-1', '#ext-28', '#ramen-shin', '#settings']) { await go(page, x); await page.waitForSelector('#view .two>div'); const got = await cols(); t.ok(got === want, `${w}×${h} ${x} ${want}칸이어야 하는데 ${got}`); if (x === '#ext-28') await check(page, `${w}×${h} ${x}`, t); } }
    await ctx.close(); }
  t.done(); await b.close(); s.close();
})();
