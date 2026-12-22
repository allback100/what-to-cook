// 오늘 화면의 재료 바로 넣기 + 첫 화면 고르기
const { serve, open, reporter, chromium, realErr, go, settle, day, RICH } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('quickadd'), E = [];
  const ST = { ...RICH, dislike: ['버섯'], allergy: ['우유'], used: [{ n: '애호박', d: day(-3), k: 1 }, { n: '애호박', d: day(-1), k: 1 }, { n: '어묵', d: day(-1), k: 0 }] };
  const { page, errs } = await open(b, { w: 390, mobile: true, hash: '#home', state: ST }); E.push(errs); const ev = f => page.evaluate(f), chips = () => page.locator('.qchip').evaluateAll(l => l.map(x => x.dataset.qa));
  let c = await chips(); t.ok(c[0] === '애호박' && c[1] === '어묵', '다시 살 재료가 앞: ' + c); t.ok(!c.includes('버섯') && !c.includes('우유') && !c.includes('계란'), '싫어하는 것·알레르기·있는 것은 빠짐: ' + c);
  await page.click('.qchip >> nth=0'); t.ok(await ev(() => state.sel.includes('애호박') && state.recent[0] === '애호박') && /애호박 넣었어요/.test(await page.locator('.qdone').textContent()), '눌러서 넣기'); t.ok(!(await chips()).includes('애호박'), '넣은 것은 목록에서 빠짐');
  const sum = await page.locator('.hsum').textContent(); t.ok(/재료 13개/.test(sum), '재료 수가 바로 바뀜: ' + sum);
  await page.fill('#qaAdd', '달걀 상추 고래밥2'); await page.click('#qaForm [type=submit]'); let st = await ev(() => state); t.ok(st.sel.includes('상추') && st.custom.includes('고래밥2') && st.sel.filter(x => x === '계란').length === 1, '여러 개 쓰기 (있는 것은 겹치지 않음)');
  t.ok(/애호박, 상추, 고래밥2 넣었어요/.test(await page.locator('.qdone').textContent()), '이어서 넣은 것도 함께 보임'); t.ok(await page.inputValue('#qaAdd') === '' && await page.evaluate(() => document.activeElement.id !== 'qaAdd'), '넣은 뒤 칸을 비우고 자판을 닫음');
  t.ok(!/찾은 재료/.test(await page.locator('#qaChips').textContent()), '넣은 뒤에는 자주 사는 재료로 돌아감'); t.ok(await ev(() => getComputedStyle(document.querySelector('.qdact')).backgroundColor === 'rgba(0, 0, 0, 0)' && document.querySelector('.qdone').getBoundingClientRect().height < 84), '넣었다는 줄은 두 줄까지, 예전 꾸밈과 안 겹침');
  // 유통기한으로 이어짐
  await page.click('[data-qaexp]'); await settle(page); t.ok(await ev(() => HASH()) === 'expiry', '유통기한 화면으로'); const top = (await page.locator('[data-exprow]').evaluateAll(l => l.slice(0, 3).map(x => x.dataset.exprow))).sort().join(); t.ok(top === ['고래밥2', '상추', '애호박'].sort().join(), '방금 넣은 재료가 맨 위: ' + top);
  await go(page, '#home'); t.ok(!(await page.locator('.qdone').count()), '다른 화면에 다녀오면 안내가 사라짐'); await go(page, '#expiry'); t.ok(/가까운 날짜부터/.test(await page.locator('.lead').textContent()), '두 번째 들어가면 원래 순서');
  // 되돌리기는 방금 넣은 것만
  await go(page, '#home'); await page.fill('#qaAdd', '연근 미역'); await page.click('#qaForm [type=submit]'); await ev(() => { state.shop.push({ n: '귤', from: '', b: false }); save(); }); await page.click('[data-qaundo]'); st = await ev(() => state); t.ok(!st.sel.includes('연근') && !st.custom.includes('연근') && !st.sel.includes('미역') && !st.custom.includes('미역') && st.sel.includes('상추') && st.shop.some(x => x.n === '귤'), '되돌리기는 방금 넣은 재료만');
  // 찾기: 초성, 쓰던 낱말만 지우기
  await page.fill('#qaAdd', '연근 ㅅㄱㄱ'); c = await chips(); t.ok(c.includes('소고기'), '마지막 낱말로 찾기(초성): ' + c); await page.click('.qchip[data-qa="소고기"]'); t.ok(await page.inputValue('#qaAdd') === '연근 ' && await ev(() => state.sel.includes('소고기')), '고르면 앞에 쓴 글은 남음');
  await page.fill('#qaAdd', 'ㄱ'); await page.click('#qaForm [type=submit]'); t.ok(!(await ev(() => state.custom.includes('ㄱ'))) && /초성/.test(await page.locator('#toast').textContent()), '초성이 재료로 들어가지 않음');
  await page.fill('#qaAdd', '계란'); t.ok(await page.locator('.qchip[data-qa="계란"]').isDisabled(), '이미 있는 재료 표시'); await page.click('#qaForm [type=submit]'); t.ok(/이미/.test(await page.locator('#toast').textContent()), '이미 있으면 알려 줌');
  await page.fill('#qaAdd', '   '); await page.click('#qaForm [type=submit]'); t.ok(/이름을 써/.test(await page.locator('#toast').textContent()), '빈칸'); await page.fill('#qaAdd', '<img/src=x onerror=window.__x=1>'); await page.click('#qaForm [type=submit]'); await settle(page); t.ok(!(await ev(() => window.__x)), '태그를 써도 실행 안 됨');
  // 말하기 (앱의 대답 흉내)
  await go(page, '#home'); await page.fill('#qaAdd', ''); await ev(() => { __appSpeech({ state: 'listening' }); __appSpeech({ state: 'partial', text: '가지' }); __appSpeech({ state: 'final', text: '가지 오이.' }); }); t.ok(await page.inputValue('#qaAdd') === '가지 오이' && /추가/.test(await page.locator('#hint').textContent()), '말로 넣기');
  // 처음 쓰는 사람: 예시 재료를 고르기 전에는 칸이 없고, 고른 뒤에는 있음
  const f = await open(b, { w: 390, mobile: true }); E.push(f.errs); t.ok(!(await f.page.locator('#qaForm').count()) && await f.page.locator('.startbox').count() === 1, '처음에는 안내만'); 
  const nw = await open(b, { state: { whoSet: true, sel: [], custom: [] }, hash: '#home' }); E.push(nw.errs); t.ok(/바로 넣기/.test(await nw.page.locator('#qaChips').textContent()), '기록이 없으면 "바로 넣기"');
  await nw.page.evaluate(() => { state.expOn = false; }); await nw.page.click('.qchip >> nth=0'); t.ok(!(await nw.page.locator('[data-qaexp]').count()), '유통기한 기능을 껐으면 묻지 않음');
  // 첫 화면 고르기
  await go(page, '#settings'); t.ok(await page.locator('[data-start="home"]').getAttribute('aria-checked') === 'true', '기본은 오늘');
  for (const [k, sel] of [['ingredients', '#addForm'], ['recipes', '.mybar'], ['shop', '#shopForm'], ['home', '.hh']]) {
    await go(page, '#settings'); await page.click(`[data-start="${k}"]`); t.ok(await ev(() => HASH()) === 'settings', '고르는 동안 화면은 그대로');
    const p2 = await page.context().newPage(); const e2 = []; p2.on('pageerror', e => e2.push(String(e))); await p2.goto(page.url().split('#')[0]); await p2.waitForSelector(sel); await settle(p2); t.ok(await p2.evaluate(k => (HASH() || 'home') === k, k), `열면 ${k}`); t.ok(await p2.locator('#topnav [aria-current]').count() <= 1, '메뉴 표시');
    const others = ['home', 'ingredients', 'recipes', 'shop', 'mine'].filter(x => x !== k); for (const o of others) { await p2.click(`#topnav [data-go="${o}"]`); await settle(p2); } await p2.goBack(); await settle(p2); t.ok(await p2.locator(sel).count() === 1 && await p2.evaluate(k => (HASH() || 'home') === k, k), `${k}: 탭을 여러 번 옮겨도 뒤로 한 번이면 첫 화면`);
    await p2.goto(page.url().split('#')[0] + '#mine'); await p2.reload(); await settle(p2); t.ok(await p2.evaluate(() => HASH()) === 'mine', '주소에 화면이 있으면 그 화면'); t.ok(!e2.length, e2.join()); await p2.close(); }
  t.ok(await ev(() => clean({ start: 'x' }).start === 'home' && clean({}).start === 'home'), '깨진·예전 저장값은 오늘');
  for (const w of [320, 390, 800]) for (const fs of [0, 2]) { const o = await open(b, { w, h: 800, mobile: true, hash: '#home', state: { ...ST, fs } }); await o.page.fill('#qaAdd', '연근 트러플오일소스양념장 미역 상추'); await o.page.click('#qaForm [type=submit]'); await require('./layout').check(o.page, `${w}px 글자${fs} 넣은 뒤`, t); if (process.env.SHOT) await o.page.screenshot({ path: `${process.env.SHOT}/q_${w}_${fs}.png` }); await o.ctx.close(); }
  t.ok(!realErr(E.flat()).length, realErr(E.flat()).join('|')); t.done(); await b.close(); s.close();
})().catch(e => { console.log('[quickadd] 중단:', e.message.slice(0, 400)); process.exit(1); });
