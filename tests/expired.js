// 기한 지난 재료: '나중에'를 눌러도 추천 계산(바로 가능·먼저 써요·대체·코스·뽑기·식단·하나만 더)에 들어가지 않고, 데이터는 남으며, 날짜를 고치면 다시 센다
const { serve, open, reporter, chromium, go, day, settle, realErr } = require('./lib');
const SEA = ['간장', '소금', '식용유'];
(async () => {
  const s = await serve(), b = await chromium.launch(), R = reporter('expired');
  const step = async fn => { try { await fn(); } catch (e) { R.ok(false, '중단: ' + e.message.split('\n')[0]); } };
  const later = async page => { try { await page.waitForSelector('#expAsk', { timeout: 1500 }); } catch (e) { return false; } await page.click('[data-expok="0"]'); return true; };
  const look = page => page.evaluate(() => { const rk = ranked(), uses = m => [...m.r.main, ...m.r.opt].includes('두부') && m.r.main.includes('두부');
    return { ready: rk.ready.filter(uses).map(m => m.r.name), first: RECIPES.some(r => soonIngs(r).includes('두부')), why: rankAll().some(m => /두부/.test((whyText(m) + pickWhy(m)).replace(/두부[^·]*만 더.*/, ''))), course: (() => { COURSE = null; courseMake(3); return COURSE.names.filter(n => RECIPES.find(r => r.name === n).main.includes('두부')); })(), unlock: unlocks().find(u => u.n === '두부') }; });
  for (const d of [-5, -1, 0, 1, 3, 4]) {
    const { ctx, page, errs } = await open(b, { timeout: 4000, once: true, state: { whoSet: true, sel: ['두부', ...SEA], exp: { 두부: day(d) } } });
    const asked = await later(page), v = await look(page), late = d < 0;
    R.ok(asked === late, `${d}일: 묻는 창 ${asked}`);
    R.ok(late ? !v.ready.length : v.ready.includes('두부조림') || v.ready.length > 0, `${d}일: 두부 요리 바로 가능 ${v.ready}`);
    R.ok(v.first === (d >= 0 && d <= 3), `${d}일: '먼저 써요' ${v.first}`); if (late) R.ok(!v.why, `${d}일: 추천 이유에 두부`);
    R.ok(late ? !v.course.length : v.course.length > 0, `${d}일: 코스 ${v.course}`);
    R.ok(late ? v.unlock && v.unlock.rs.length > 0 : !v.unlock, `${d}일: 하나만 더 사면 ${JSON.stringify(v.unlock && v.unlock.rs.length)}`);
    // 화면: 추천 목록·뽑기·식단 채우기·코스 화면
    await go(page, 'recipes'); const ready = await page.evaluate(() => [...document.querySelectorAll('[data-rp="ready"] .card')].map(c => c.innerText).join('|')); R.ok(late ? !/두부조림/.test(ready) : /두부/.test(ready), `${d}일: 추천 화면의 바로 가능`);
    if (late) { await go(page, 'home'); const h = await page.evaluate(() => document.getElementById('view').innerText); R.ok(/기한이 지난 재료/.test(h) && !/먼저 써야 할 재료/.test(h), `${d}일: 오늘 화면에서 지난 재료를 따로 보여 줌`);
      await go(page, 'plan'); await page.click('[data-planfill]').catch(() => {}); R.ok(!(await page.evaluate(() => state.plan.flat().some(n => { const r = RECIPES.find(x => x.name === n), m = match(r); return !m.miss.length && r.main.includes('두부'); }))), `${d}일: 식단 자동 채우기`);
      await go(page, 'course'); const c = await page.evaluate(() => document.getElementById('view').innerText); R.ok(!/두부 사용/.test(c), `${d}일: 코스 화면`); }
    R.ok(await page.evaluate(e => state.sel.includes('두부') && state.exp['두부'] === e && JSON.parse(localStorage.getItem('naengteol-v1')).exp['두부'] === e, day(d)), `${d}일: 원래 데이터가 바뀜`);
    if (late) { await go(page, 'expiry'); await page.fill('[data-expd="두부"]', day(5)); await page.dispatchEvent('[data-expd="두부"]', 'change'); const w = await look(page); R.ok(w.ready.length > 0 && w.course.length > 0, `${d}일: 날짜를 고쳤는데 다시 세지 않음`); }
    R.ok(!realErr(errs).length, `${d}일 오류 ` + realErr(errs)[0]); await ctx.close();
  }
  // 지난 재료가 선택 재료면 그 재료만 빼고 요리는 남는다
  await step(async () => { const { ctx, page } = await open(b, { timeout: 4000, once: true, state: { whoSet: true, sel: ['김치', '돼지고기', '두부', '대파', '양파', ...SEA, '고춧가루'], exp: { 두부: day(-2) } } }); await later(page);
    const v = await page.evaluate(() => { const m = ranked().ready.find(m => m.r.name === '김치찌개'); return m && { got: m.got, why: whyText(m) + pickWhy(m) }; }); R.ok(v && !/두부/.test(v.why), '김치찌개는 남고 이유에 두부가 없어야 함 ' + JSON.stringify(v)); await ctx.close(); });
  // 대체 재료로도 쓰지 않는다 (메추리알 → 기한 지난 계란)
  await step(async () => { const { ctx, page } = await open(b, { timeout: 4000, once: true, state: { whoSet: true, sel: ['스팸', '소시지', '밥', ...SEA], exp: { 스팸: day(-3), 소시지: day(-3) } } }); await later(page); R.ok(await page.evaluate(() => !subFor('베이컨', true) && !subFor('소시지', true)), '기한 지난 재료를 대신 쓰라고 함'); await ctx.close(); });
  // 공공 레시피·뽑기·라면도 같다, 다시 사서 넣으면 옛 날짜가 지워진다
  await step(async () => { const { ctx, page } = await open(b, { timeout: 4000, once: true, state: { whoSet: true, sel: ['두부', '계란', '밥', ...SEA], exp: { 두부: day(-2) }, shop: [{ n: '두부', from: '', b: true }], ramen: ['shin'] } }); await later(page); await page.evaluate(() => loadExt());
    R.ok(await page.evaluate(() => !extMatches().some(m => m.got.includes('두부'))), '공공 레시피가 기한 지난 두부를 씀');
    R.ok(await page.evaluate(() => !ramenFit(RAMEN[0]).goods.includes('두부')), '라면이 기한 지난 두부를 권함');
    await go(page, 'recipes'); await page.emulateMedia({ reducedMotion: 'reduce' }); const got = new Set(); for (let i = 0; i < 6; i++) { if (!await page.locator('[data-rand]').count()) break; await page.click('[data-rand]'); await settle(page); got.add(await page.evaluate(() => randName)); } R.ok(!await page.evaluate(l => l.some(n => n && RECIPES.find(r => r.name === n).main.includes('두부')), [...got]), '뽑기에 두부 요리 ' + [...got]);
    await go(page, 'shop'); await page.click('[data-stock]'); R.ok(await page.evaluate(() => state.sel.includes('두부') && !state.exp['두부'] && can('두부')), '새로 산 두부가 여전히 지난 것으로 처리됨'); await ctx.close(); });
  // 어림 날짜 표시와 '날짜 고치기'
  await step(async () => { const { ctx, page } = await open(b, { timeout: 4000, once: true, hash: '#expiry', state: { whoSet: true, sel: ['두부', '계란', ...SEA] } }); await page.click('[data-expauto]'); R.ok(/어림/.test(await page.evaluate(() => document.querySelector('[data-exprow="두부"]').innerText)), '앱이 넣은 날짜에 어림 표시가 없음');
    await page.fill('[data-expd="두부"]', day(2)); await page.dispatchEvent('[data-expd="두부"]', 'change'); R.ok(!/어림/.test(await page.evaluate(() => document.querySelector('[data-exprow="두부"]').innerText)), '직접 고친 날짜에 어림 표시가 남음'); R.ok(await page.evaluate(() => { const s = clean(JSON.parse(localStorage.getItem('naengteol-v1'))); return s.expEst.includes('계란') && !s.expEst.includes('두부'); }), '다시 열면 어림 표시가 사라짐'); await ctx.close(); });
  await step(async () => { const { ctx, page } = await open(b, { timeout: 4000, once: true, state: { whoSet: true, sel: ['두부', ...SEA], exp: { 두부: day(-2) } } }); await page.waitForSelector('#expAsk'); await page.click('[data-expok="3"]'); await settle(page); R.ok(await page.evaluate(() => location.hash === '#expiry' && state.sel.includes('두부')), '날짜 고치기'); await ctx.close(); });
  await b.close(); s.close(); R.done();
})();
