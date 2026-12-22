// 새 기능 흐름: 오늘·냉털 코스·하나만 더 사면·다 쓴 재료·되돌리기·장보기 직접 쓰기·요리 모드(공공데이터)·뒤로 가기
const { serve, open, reporter, chromium, realErr, go, settle, RICH, day } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('flow');
  const { page, errs } = await open(b, { w: 390, mobile: true, state: RICH }); const ev = f => page.evaluate(f), click = q => page.locator(q).first().click(), txt = q => page.locator(q).first().textContent();
  t.ok(/뭐 해 먹지/.test(await txt('#view h2')), '첫 화면은 오늘'); t.ok(await page.locator('#topnav button').count() === 5, '아래 메뉴 5개');
  // 오늘: 다른 요리·오늘 식단과 안 겹침
  const p1 = await txt('.ptt'); await click('[data-pick]'); t.ok(await txt('.ptt') !== p1, '다른 요리'); t.ok(await ev(() => { const d = state.plan[courseDay(0)]; return !homePicks(ranked()).some(m => d.includes(m.r.name)); }), '오늘 식단과 추천이 겹치지 않음');
  // 하나만 더 사면: 숫자가 실제로 맞는지 전부 확인
  t.ok(await ev(() => { const b0 = ranked().ready.length, u = unlocks(), keep = JSON.stringify(state); return u.length > 0 && u.every(x => { state = JSON.parse(keep); state.sel.push(x.n); const d = ranked().ready.length - b0; state = JSON.parse(keep); return d === x.rs.length; }); }), '재료를 사면 늘어나는 요리 수가 실제와 같음');
  const un = await page.locator('.buychip').first().getAttribute('data-shop'); await click('.buychip'); t.ok((await ev(() => state.shop.map(x => x.n))).includes(un), '눌러서 장보기에 담김'); t.ok(/장보기에 담았어요/.test(await txt('#toast')), '담았다는 안내');
  await click('[data-toast]'); await settle(page); t.ok(await ev(() => HASH()) === 'shop', "'보기'를 누르면 장보기로");
  // 냉털 코스
  await go(page, '#course');
  for (const d of [2, 3, 5, 7]) { await click(`[data-cdays="${d}"]`); const c = await ev(() => ({ n: COURSE.names, ok: COURSE.names.every(n => ranked().ready.some(m => m.r.name === n)) })); t.ok(c.n.length === d && new Set(c.n).size === d && c.ok, `${d}일 코스: ${c.n}`); }
  t.ok(await ev(() => { courseMake(3); const it = courseIngs(), use = ns => it.filter(i => ns.some(n => usesIng(RECIPES.find(r => r.name === n), i))).length; const top = ranked().ready.slice(0, 3).map(m => m.r.name); return use(COURSE.names) >= use(top); }), '추천 앞 3개보다 재료를 더 많이(또는 같게) 씀');
  t.ok(await ev(() => { courseMake(3); return usesIng(RECIPES.find(r => r.name === COURSE.names[0]), '콩나물') || usesIng(RECIPES.find(r => r.name === COURSE.names[0]), '두부'); }), '첫날에 급한 재료');
  const c0 = await ev(() => { viewCourse(); return COURSE.names.slice(); }); await click('[data-cswap="1"]'); const c1 = await ev(() => COURSE.names); t.ok(c1[1] !== c0[1] && c1[0] === c0[0] && c1[2] === c0[2], '바꾸기는 그날만');
  for (let i = 0; i < 40; i++) await click('[data-cswap="0"]'); t.ok(await ev(() => new Set(COURSE.names).size === COURSE.names.length), '계속 바꿔도 겹치지 않음');
  const pl0 = await ev(() => JSON.stringify(state.plan)); await click('[data-cplan]'); await settle(page); t.ok(await ev(() => HASH() === 'plan' && COURSE.names.every((n, i) => state.plan[courseDay(i)].includes(n))), '식단에 들어감'); await click('[data-toast]'); t.ok(await ev(() => JSON.stringify(state.plan)) === pl0, '식단 되돌리기');
  // 다 만들었어요 → 다 쓴 재료
  await page.evaluate(() => { location.hash = '#recipe-' + RECIPES.find(r => r.name === '김치찌개').id; }); await settle(page); await click('#view [data-made]'); t.ok(await page.locator('#xm').count() === 1, '다 쓴 재료를 물음'); t.ok(await page.locator('[data-usedok="1"]').isDisabled(), '고르기 전에는 못 누름');
  await click('[data-usedt="김치"]'); await page.check('#usedShop'); await click('[data-usedok="1"]'); let st = await ev(() => state); t.ok(!st.sel.includes('김치') && st.sel.includes('두부') && st.shop.some(x => x.n === '김치') && st.used.some(x => x.n === '김치' && x.k === 1), '고른 재료만 빠지고 장보기·기록에 남음');
  t.ok(st.log['김치찌개'].includes(day(0)), '오늘 기록'); await click('[data-toast]'); st = await ev(() => state); t.ok(st.sel.includes('김치') && st.log['김치찌개'].includes(day(0)), '재료만 되돌아오고 기록은 남음');
  await click('#view [data-made]'); t.ok(!(await ev(() => state.log['김치찌개'])).includes(day(0)) && !(await page.locator('#xm').count()), '한 번 더 누르면 기록 취소');
  // 요리 모드: 앱 요리·공공데이터, 이어서 보기
  await ev(() => loadExt()); const seq = await ev(() => EXT.find(x => x.m.length > 3).s); await go(page, '#ext-' + seq); await click('[data-cookx]'); await click('[data-cookmove="1"]'); await click('[data-cookmove="1"]'); await click('[data-cookpanel="ings"]'); t.ok((await txt('.ck-panel')).length > 5, '공공데이터 재료 보기'); await click('[data-cookclose]'); await click('[data-cookx]'); t.ok(/^3 \//.test(await txt('.cook-top span')), '보던 단계부터');
  while (await page.locator('[data-cookmove="1"]').count()) await click('[data-cookmove="1"]'); await click('[data-cookdone]'); t.ok((await ev(s => state.log, seq))['ext:' + seq].includes(day(0)) && !(await page.locator('#cook').count()), '요리 모드에서 기록'); await ev(() => modalClose());
  // "사용"이라고 적은 재료 수와 "N개 중 M개 보유"가 어긋나지 않는지 (전체 추천)
  const bad = await ev(() => extMatches().filter(m => { const u = /pill ok">(.*?) 사용/.exec(gotPill(m, 99, '')); return u ? !extWhy(m).have : extWhy(m).have > 0; }).map(m => m.x.n)); t.ok(!bad.length, `사용 재료와 보유 수가 어긋남 ${bad.length}개: ${bad.slice(0, 5)}`);
  // 장보기 직접 쓰기·구역 정렬·냉장고에 넣기
  await go(page, '#shop'); await page.fill('#shopAdd', '우유 달걀 휴지'); await click('#shopForm button'); st = await ev(() => state.shop.map(x => x.n)); t.ok(st.includes('우유') && st.includes('계란') && st.filter(x => x === '휴지').length === 1, '직접 쓰기: ' + st); 
  await click('[data-unshop="우유"]'); t.ok(!(await ev(() => inShop('우유')))); await click('[data-toast]'); t.ok(await ev(() => inShop('우유')), '장보기 되돌리기');
  const id = await ev(() => state.shop.findIndex(x => x.n === '우유')); await page.locator('#sh' + id).check({ force: true }); t.ok(await ev(() => state.shop.find(x => x.n === '우유').b), '구역별로 모아도 체크가 맞는 줄에'); await click('[data-stock]'); t.ok(await ev(() => state.sel.includes('우유') && state.sel.includes('애호박') && !inShop('우유')), '냉장고에 넣기');
  // 비우기 되돌리기
  await go(page, '#ingredients'); const n0 = await ev(() => picked()); await click('#clear'); t.ok(await ev(() => picked() === 0 && state.sel.includes('간장')), '비우기: 양념은 남음'); await click('[data-toast]'); t.ok(await ev(() => picked()) === n0, '비우기 되돌리기');
  // 설정에서 알레르기를 바꿔도 냉장고용 아래 바가 안 뜸
  await go(page, '#settings'); await click('[data-whoedit="al"]'); await click('[data-allergy]'); t.ok(await ev(() => $bar.hidden), '설정 화면에 바가 안 뜸'); await click('[data-whopop]'); 
  // 뒤로 가기: 탭 여러 번 → 뒤로 한 번이면 오늘
  const f = await open(b, { w: 390, mobile: true, state: RICH }); for (const g of ['ingredients', 'recipes', 'shop', 'mine']) { await f.page.click(`#topnav [data-go="${g}"]`); await settle(f.page); } await f.page.goBack(); await settle(f.page); t.ok(await f.page.locator('.hh').count() === 1, '탭을 여러 번 옮겨도 뒤로 한 번이면 오늘');
  await f.page.click('#topnav [data-go="recipes"]'); await settle(f.page); await f.page.evaluate(() => scrollTo(0, 900)); await f.page.waitForTimeout(80); const go1 = await f.page.evaluate(() => { const c = [...document.querySelectorAll('[data-rp="ready"] .card')].find(e => e.getBoundingClientRect().top > 60); c.click(); return c.dataset.go; }); await settle(f.page); await f.page.goBack(); await settle(f.page); await f.page.waitForTimeout(150); t.ok(await f.page.evaluate(g => { const r = document.querySelector(`#view [data-go="${g}"]`).getBoundingClientRect(); return r.top > -200 && r.top < innerHeight; }, go1), '요리에서 돌아오면 보던 자리');
  // 글 쓰는 동안 아래 메뉴 숨김
  await f.page.click('#topnav [data-go="shop"]'); await settle(f.page); await f.page.tap('#shopAdd'); t.ok(!(await f.page.locator('#topnav').isVisible()), '입력 중 메뉴 숨김'); await f.page.evaluate(() => document.activeElement.blur()); await f.page.waitForTimeout(150); t.ok(await f.page.locator('#topnav').isVisible(), '입력 끝나면 다시 보임');
  // 예전 저장값·백업 호환
  const old = await open(b, { state: { sel: ['계란'], fav: ['김치찌개'], log: { 김치찌개: ['2026-01-01'] }, used: 'x' } }); t.ok(await old.page.evaluate(() => Array.isArray(state.used) && state.fav.length === 1 && state.log['김치찌개'].length === 1), '예전 저장값 그대로');
  t.ok(!realErr([...errs, ...f.errs, ...old.errs]).length, realErr([...errs, ...f.errs, ...old.errs]).slice(0, 3).join('|')); t.done(); await b.close(); s.close();
})().catch(e => { console.log('[flow] 중단:', e.message.slice(0, 300)); process.exit(1); });
