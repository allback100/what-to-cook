// 태블릿·폴드 펼침(가로·세로): 넘침·글자 잘림 + 넓은 화면 배치가 켜지는지
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const { check, SCREENS } = require('./layout');
const SIZES = [[673, 841, '폴드 펼침(추정)'], [841, 673, '폴드 펼침 가로'], [768, 1024, '태블릿 세로'], [1024, 768, '태블릿 가로'], [1280, 800, '큰 태블릿 가로'], [800, 360, '휴대폰 가로'], [883, 412, '큰 휴대폰 가로']];
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('tablet');
  await Promise.all([0, 1].map(async k => { for (const [w, h, n] of SIZES.filter((_, i) => i % 2 === k)) for (const fs of [0, 2]) { const { page, ctx } = await open(b, { w, h, mobile: true, state: { ...RICH, fs } });
    if (w >= 841 && h > 600 && !fs) t.ok(await page.evaluate(() => document.documentElement.hasAttribute('data-wide')), `${n} 넓은 배치`);
    for (const x of SCREENS) { await go(page, x); await check(page, `${n} ${w}×${h} 글자${fs} ${x}`, t); } await ctx.close(); } }));
  t.done(); await b.close(); s.close();
})();
