// 기종 폭 × 폰 글꼴 배율(0.9·1.0·1.15) 넘침 검사. 글꼴 배율은 html 기본 글자 크기로 흉내냄(실제 폰과 완전히 같진 않음)
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const { check, SCREENS } = require('./layout');
const WIDTHS = [[320,'작은 폰'],[338,'플립 접힘 계열(추정)'],[360,'일반 폰'],[390,'일반 폰(큼)'],[411,'S24 울트라 계열(추정)'],[412,'대형 폰'],[600,'폴드 펼침/작은 태블릿(추정)'],[800,'태블릿']];
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('device_matrix');
  const only = (process.env.W || '').split(',').filter(Boolean).map(Number);   // 폭을 나눠 동시에 돌릴 때
  for (const [w, name] of WIDTHS.filter(x => !only.length || only.includes(x[0]))) for (const f of [0.9, 1.0, 1.15]) {
    const { page } = await open(b, { w, h: 820, mobile: w < 700, state: { ...RICH } });
    await page.addStyleTag({ content: `html{font-size:${16 * f}px !important}` });
    for (const h of SCREENS) { await go(page, h); await check(page, `${w}px(${name}) 배율${f} ${h}`, t); }
    await page.context().close();
  }
  t.done(); await b.close(); s.close();
})();
