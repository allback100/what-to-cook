// 유통기한 폰 알림(웹 쪽): 언제 무슨 글을 보낼지, 켜기·끄기·막힘·시각 바꾸기, 앱이 없거나 예전 앱일 때
const { serve, open, reporter, chromium, realErr, go, settle, day } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('noti');
  const ST = { whoSet: true, sel: ['계란', '두부', '콩나물', '김치', '대파', '간장'], custom: [], exp: { 두부: day(2), 콩나물: day(2), 계란: day(3), 김치: day(-1), 간장: day(4) } };
  const app = async (state, flags = 'window.__APP_CAN_EXPIRY=true;') => { const o = await open(b, { hash: '#home', state, mobile: true }); await o.ctx.addInitScript(`window.__m=[];window.ReactNativeWebView={postMessage:x=>window.__m.push(JSON.parse(x))};${flags}`); await o.page.reload(); await o.page.evaluate(() => { const x = document.getElementById('expAsk'); if (x) x.remove(); expAsked = true; }); return o; };
  const msgs = p => p.evaluate(() => { const r = window.__m.filter(x => x.type === 'expiry:sync'); return r; });
  const { page, errs } = await app(ST);
  await go(page, '#expiry'); t.ok(await page.locator('.notitip').count() === 1, '유통기한 화면에 켜기 안내');
  t.ok((await msgs(page)).every(m => !m.items.length && !m.ask), '켜기 전에는 예약도 권한 묻기도 없음');
  await page.click('.notitip'); let m = (await msgs(page)).pop(); t.ok(m.ask === true, '켤 때만 권한을 물음');
  t.ok(JSON.stringify(m.items.map(x => x.d)) === JSON.stringify([day(1), day(2), day(3)]), '하루 전과 당일, 하루 한 번: ' + m.items.map(x => x.d));
  t.ok(m.items[0].t === '두부·콩나물 내일까지예요', '전날 글: ' + m.items[0].t); t.ok(m.items[1].t === '두부·콩나물 오늘까지예요' && m.items[1].b.startsWith('계란 내일까지예요.'), '같은 날은 한 알림에: ' + m.items[1].t + ' / ' + m.items[1].b);
  t.ok(!JSON.stringify(m.items).includes('김치') && !JSON.stringify(m.items).includes('간장'), '지난 재료와 양념은 안 보냄'); t.ok(m.items.every(x => x.h === 17), '기본 오후 5시');
  await page.evaluate(() => __appExpiry({ ok: true, n: 3, ask: true })); t.ok(/알려 드려요/.test(await page.locator('#toast').textContent()), '켰다는 안내');
  // 날짜를 바꾸면 스스로 다시 예약, 검색어는 그대로
  await page.fill('#expQ', '두부'); const n0 = (await msgs(page)).length; await page.click('[data-expadd="두부"][data-days="7"]'); await page.waitForTimeout(750); m = (await msgs(page)); t.ok(m.length === n0 + 1 && m.at(-1).items.some(x => x.d === day(9)) && !m.at(-1).ask, '날짜 바꾸면 다시 예약(권한은 안 물음)');
  await page.evaluate(() => __appExpiry({ ok: true, n: 3, ask: false })); t.ok(await page.inputValue('#expQ') === '두부', '앱 대답이 와도 검색어가 남음');
  await page.evaluate(() => { save(); }); await page.waitForTimeout(750); t.ok((await msgs(page)).length === n0 + 1, '바뀐 게 없으면 다시 보내지 않음');
  await page.evaluate(() => { dropIngs(['계란']); save(); }); await page.waitForTimeout(750); t.ok(!JSON.stringify((await msgs(page)).at(-1).items).includes('계란'), '다 쓴 재료는 알림에서 빠짐');
  // 시각·막힘·끄기
  await go(page, '#settings'); await page.click('[data-notih="8"]'); await page.waitForTimeout(750); t.ok((await msgs(page)).at(-1).items.every(x => x.h === 8), '시각 바꾸기');
  await page.evaluate(() => __appExpiry({ ok: false, n: 0, ask: false })); t.ok(/막혀 있어요/.test(await page.locator('#view').textContent()), '폰에서 막히면 알려 줌'); await page.click('[data-noti]'); t.ok((await msgs(page)).at(-1).ask, '다시 확인하면 권한을 다시 물음');
  await page.click('[data-notick]'); t.ok(!(await msgs(page)).at(-1).items.length, '끄면 모두 지움'); await page.click('[data-notick]'); await page.click('[data-expon]'); await page.waitForTimeout(750); t.ok(!(await msgs(page)).at(-1).items.length && !(await page.locator('[data-notick]').count()), '유통기한 기능을 끄면 알림도 지움');
  // 경계: 이미 지난 시각, 재료 많을 때, 40개 제한
  t.ok(await page.evaluate(d => { state.expOn = state.expNoti = true; state.expHour = 17; state.exp = { 두부: d }; const at = h => expNotices(new Date(`${d}T${h}:00:00`)).length; return at('16') === 1 && at('18') === 0; }, day(0)), '오늘 알림 시각이 지났으면 안 보냄');
  t.ok(await page.evaluate(d => { state.custom = []; for (let i = 0; i < 60; i++) { state.custom.push('재료' + i); state.exp['재료' + i] = addDays(d, i + 1); } state.exp['재료0'] = state.exp['재료1'] = state.exp['재료2'] = state.exp['재료3'] = addDays(d, 5); const r = expNotices(); return r.length === 30 && r.some(x => /외 \d+개/.test(x.t)) && r.every(x => x.t.length <= 60 && x.b.length <= 160); }, day(0)), '재료가 많아도 30일치·글자 수 안');
  // 예전 앱과 브라우저
  const old = await app({ ...ST, expNoti: true }, ''); await go(old.page, '#settings'); await old.page.waitForTimeout(1000); t.ok(!(await msgs(old.page)).length && /다음 앱 버전/.test(await old.page.locator('#view').textContent()), '예전 앱: 보내지 않고 안내만'); await go(old.page, '#expiry'); t.ok(!(await old.page.locator('.notitip').count()), '예전 앱: 켜기 버튼 없음');
  const web = await open(b, { hash: '#settings', state: ST }); t.ok(!(await web.page.locator('[data-notick]').count()) && !/다음 앱 버전/.test(await web.page.locator('#view').textContent()), '브라우저: 아무것도 안 보임');
  t.ok(await web.page.evaluate(() => { const c = clean({ expNoti: 'x', expHour: 99 }); return c.expNoti === false && c.expHour === 17; }), '깨진 저장값');
  t.ok(await web.page.evaluate(() => { const c = clean({ shop: [{ n: '호상요구르트' }, { n: '달걀' }, { n: '달걀흰자' }] }).shop.map(x => x.n).join(); return c === '호상요구르트,계란,달걀흰자'; }), '장보기 이름은 다시 켜도 그대로 (옛 이름 전체만 바꿈)');
  for (const st of [undefined, { ...ST, custom: ['toString'] }]) { const o = await open(b, { hash: '#expiry', state: st }); await o.page.evaluate(() => { state.custom.push('constructor'); save(); route(); }); await settle(o.page); t.ok(await o.page.locator('[data-exprow="constructor"]').count() === 1 && !realErr(o.errs).length, '이상한 이름의 재료: ' + realErr(o.errs)); await o.ctx.close(); }
  // 화면 폭
  for (const w of [320, 390]) for (const fs of [0, 2]) { const o = await open(b, { w, h: 800, mobile: true, hash: '#home', state: { ...ST, exp: { 두부: day(2) }, expNoti: w === 390, fs } }); await o.ctx.addInitScript('window.ReactNativeWebView={postMessage(){}};window.__APP_CAN_EXPIRY=true'); await o.page.reload(); for (const h of ['#expiry', '#settings']) { await go(o.page, h); if (w === 390) await o.page.evaluate(() => __appExpiry({ ok: false })); await require('./layout').check(o.page, `${w}px 글자${fs} ${h}`, t); if (process.env.SHOT) await o.page.screenshot({ path: `${process.env.SHOT}/n_${w}_${fs}_${h.slice(1)}.png` }); } await o.ctx.close(); }
  t.ok(!realErr([...errs, ...old.errs, ...web.errs]).length, realErr([...errs, ...old.errs, ...web.errs]).join('|')); t.done(); await b.close(); s.close();
})().catch(e => { console.log('[noti] 중단:', e.message.slice(0, 300)); process.exit(1); });
