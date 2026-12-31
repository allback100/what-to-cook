// 재료 "한 줄로 보기"(iflat) 켜고 끄기, 정렬 검사
const { serve, open, reporter, chromium, settle } = require('./lib'); const { check } = require('./layout');
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('flat');
  for (const iflat of [false, true]) for (const isort of ['', 'asc', 'desc']) {
    const { page, errs } = await open(b, { w: 360, mobile: true, hash: '#ingredients', state: { iflat, isort, whoSet: true } });
    const n = await page.locator('[data-ing]').count(); t.ok(n >= 150, `iflat=${iflat} sort=${isort || '기본'} 타일 ${n}`);
    await settle(page);   // 안내 글은 그린 다음 순간에 칸에 맞춰 바뀐다
    await check(page, `iflat=${iflat} sort=${isort || '기본'}`, t);
    const real = errs.filter(e => !/ERR_TUNNEL|ERR_CONNECTION|Failed to load resource/.test(e)); t.ok(real.length === 0, '콘솔 오류 ' + real.join('|'));
  }
  t.done(); await b.close(); s.close();
})();
