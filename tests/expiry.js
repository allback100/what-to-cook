// 유통기한: 계산·늘리기·지우기·한 번에 채우기(넣은 날짜는 안 바뀜)·지난 재료 물어보기·추천 순서
const { serve, open, reporter, chromium, realErr, go, day } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('expiry');
  const { page, errs } = await open(b, { hash: '#expiry', state: { whoSet: true, sel: ['계란', '두부', '콩나물', '김치', '밥', '대파', '간장'], custom: ['고래밥'], exp: { 두부: day(2) } } });
  const exp = () => page.evaluate(() => state.exp), click = q => page.locator(q).first().click();
  t.ok(!(await page.locator('[data-exprow="간장"]').count()), '양념은 빠짐'); t.ok(await page.locator('[data-exprow]').first().getAttribute('data-exprow') === '두부', '가까운 날짜가 맨 위');
  await click('[data-expadd="계란"][data-days="7"]'); t.ok((await exp())['계란'] === day(7), '+1주'); await click('[data-expadd="계란"][data-days="3"]'); t.ok((await exp())['계란'] === day(10), '한 번 더 누르면 더해짐');
  await click('[data-expclr="계란"]'); t.ok(!(await exp())['계란'], '지우기');
  await page.fill('[data-expd="계란"]', day(5)); await page.dispatchEvent('[data-expd="계란"]', 'change'); t.ok((await exp())['계란'] === day(5), '날짜 직접 입력');
  await click('[data-expauto]'); const e = await exp(); t.ok(e['두부'] === day(2) && e['계란'] === day(5), '한 번에 채워도 넣은 날짜는 그대로'); t.ok(e['콩나물'] > day(0) && e['대파'] > day(0), '빈 재료는 채워짐'); t.ok(!e['고래밥'], '보관 기간을 모르는 재료는 비워 둠'); t.ok(!e['간장'], '양념은 안 채움');
  await click('[data-toast]'); t.ok(JSON.stringify(Object.keys(await exp()).sort()) === JSON.stringify(['계란', '두부'].sort()), '되돌리기');
  await page.fill('#expQ', '두부'); t.ok(await page.locator('[data-exprow]:visible').count() === 1, '검색');
  t.ok((await page.locator('#topnav [data-go="ingredients"] b').textContent()) === '1', '메뉴 숫자는 3일 안 재료 수');
  await go(page, '#home'); t.ok((await page.locator('.ugchip').allTextContents()).some(x => x.includes('두부') && x.includes('D-2')), '오늘 화면에 급한 재료');
  t.ok(await page.evaluate(() => { const m = homePicks(ranked())[0]; return m.r.main.concat(m.r.opt).includes('두부'); }), '첫 추천이 급한 재료를 씀');
  // 지난 재료 묻기: 버렸어요·다 먹었어요·나중에
  for (const [k, n, u] of [['1', 0, 0], ['2', 0, 1], ['0', 1, null]]) { const p = await open(b, { state: { whoSet: true, sel: ['계란', '두부'], exp: { 두부: day(-1) } } }); await p.page.waitForSelector('#expAsk'); await p.page.click(`[data-expok="${k}"]`);
    const r = await p.page.evaluate(() => ({ has: +state.sel.includes('두부'), u: state.used[0] ? state.used[0].k : null })); t.ok(r.has === n && r.u === u, `지난 재료 답 ${k}: ${JSON.stringify(r)}`); t.ok(!realErr(p.errs).length, realErr(p.errs).join()); await p.ctx.close(); }
  const off = await open(b, { state: { whoSet: true, expOn: false, sel: ['계란', '두부'], exp: { 두부: day(-1) } } }); await off.page.waitForTimeout(700); t.ok(!(await off.page.locator('#expAsk').count()), '꺼 두면 묻지 않음');
  t.ok(!realErr(errs).length, realErr(errs).join('|')); t.done(); await b.close(); s.close();
})();
