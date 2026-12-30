// 2차 독립 QA 14건 (B01·A01~A05·S01·T01·C01·E01~E03·U01·U02)
const { serve, open, reporter, chromium, go } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('qa2');
  const step = async (n, st, f, o = {}) => { let c; try { c = await open(b, { state: { whoSet: true, ...st }, timeout: 4000, ...o }); await f(c.page); } catch (e) { t.ok(false, `${n}: 중단 ${e.message.split('\n')[0]}`); } if (c) await c.ctx.close(); };
  const ymd = d => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };

  await step('B01', { allergy: ['우유'], sel: ['양파'] }, async p => {
    await go(p, 'settings');
    const r = await p.evaluate(() => {
      localStorage.setItem(BK_OLD, JSON.stringify({ when: '1월 1일 00:00', data: { ...keepOf(), allergy: ['계란'] } }));
      const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === BK_OLD) throw new Error('quota'); return set.call(this, k, v); };
      bkPending = { data: { ...keepOf(), allergy: ['밀'] } }; const x = document.createElement('button'); x.dataset.bk = 'apply'; document.getElementById('view').appendChild(x); x.click();
      return state.allergy.join();
    });
    t.ok(r === '우유', `B01 사본을 못 만들면 불러오지 않는다: ${r}`);
  });
  await step('A01', { allergy: ['계란'], shop: [{ n: '계란' }] }, async p => {
    await go(p, 'shop'); t.ok(/알레르기 주의/.test(await p.innerText('.shop-l')), 'A01 직접 쓴 장보기에 경고');
    const share = () => p.evaluate(() => new Promise(ok => { window.__APP_CAN_SHARE = true; window.ReactNativeWebView = { postMessage: m => ok(JSON.parse(m).text) }; shareShop(); }));
    t.ok(!/알레르기/.test(await share()), 'A01 고르지 않으면 공유 글에 넣지 않는다');
    await p.check('[data-shopal]'); t.ok(/알레르기 주의: 계란/.test(await share()), 'A01 고르면 넣는다');
  });
  await step('A02', { allergy: ['계란'], sel: ['계란', '밥', '간장'], fav: ['계란볶음밥'] }, async p => {
    await go(p, 'mine'); const c = await p.locator('.card', { hasText: '계란볶음밥' }).first().innerText(); t.ok(!/바로 가능|만 더/.test(c), `A02 즐겨찾기: ${c.replace(/\n/g, ' ')}`);
  });
  await step('A03·A04', { allergy: ['우유'] }, async p => {
    await p.evaluate(() => loadExt());
    const r = await p.evaluate(() => Object.fromEntries([217, 588, 799, 216, 589].map(n => [n, EXT.find(x => x.s === n)])));
    t.ok(!r[217].i.length && !r[588].i.length, 'A04 맞지 않는 재료 목록을 비운다'); t.ok(r[216].i.length && r[589].i.length, 'A04 맞는 쪽은 그대로'); t.ok(r[799].d === '', 'A03 점 하나인 분량');
    await go(p, 'ext-799'); await p.click('.startcook'); await p.click('[data-cookpanel="ings"]'); const x = await p.innerText('#cook');
    t.ok(/재료 목록이 없/.test(x) && /우유/.test(x), 'A03 재료 보기에도 안내와 경고');
  });
  for (const [al, id] of [['견과류', 318], ['대두', 927], ['밀', 1080]]) await step(`A05 ${id}`, { allergy: [al] }, async p => {
    await go(p, 'search'); await p.evaluate(() => loadExt()); const n = await p.evaluate(id => EXT.find(x => x.s === id).n, id); await p.fill('#findQ', n); await p.waitForTimeout(500);
    t.ok(/안전을 위해 뺐/.test(await p.innerText('#findOut')), `A05 ${id} 뺀 까닭`);
  });
  await step('S01', {}, async p => {
    await p.evaluate(() => loadExt());
    const r = await p.evaluate(() => [231, 293, 700, 738, 834, 943, 944, 966, 982, 1073, 1094].filter(id => { const x = EXT.find(e => e.s === id); if (!x) return false; findQ = x.n; findCat = ''; const f = findAll(); return !f.ext.some(y => y.k.x.s === id) && !f.own.some(y => y.m.r.name === x.n); }));
    t.ok(!r.length, `S01 제목으로 못 찾음: ${r}`);
  });
  await step('T01', {}, async p => {
    await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === TKEY) throw new Error('quota'); return window.__set.call(this, k, v); }; startTimer(600, '가'); });
    t.ok(/저장하지 못/.test(await p.innerText('#timers')), 'T01 실패를 알린다');
    await p.evaluate(() => { Storage.prototype.setItem = window.__set; }); await p.waitForTimeout(900);
    t.ok(!/저장하지 못/.test(await p.innerText('#timers')) && await p.evaluate(() => !!localStorage.getItem(TKEY)), 'T01 다시 저장한다');
  });
  for (const [w, h] of [[338, 360], [360, 320], [320, 640]]) await step(`C01 ${w}×${h}`, { fs: 3, sel: ['계란', '밥', '간장'] }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES.find(r => r.name === '계란볶음밥').id)); await p.click('.startcook'); await p.evaluate(() => { startTimer(600, '첫 번째'); startTimer(700, '두 번째'); startTimer(800, '세 번째'); cookFit(); }); await p.click('[data-cookmove="1"]'); await p.waitForTimeout(300);
    const bad = await p.evaluate(() => [...document.querySelectorAll('.cook-nav button')].filter(e => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return r.bottom > innerHeight + 1 || !(x && (x === e || e.contains(x))); }).length);
    t.ok(!bad, `C01 ${w}×${h} 가려진 단추 ${bad}`);
  }, { w, h });
  await step('E01', { expOn: true, sel: ['두부'], exp: { 두부: ymd(-1) } }, async p => { await go(p, 'settings'); t.ok(/끄면 날짜가 지난 재료\(두부\)/.test(await p.innerText('#view')), 'E01 끄기 전에 영향 안내'); });
  await step('E02', { expOn: true, sel: ['두부'], exp: { 두부: ymd(-1) }, expEst: ['두부'] }, async p => {
    const r = await p.evaluate(() => { qaPut(['두부']); const x = document.createElement('button'); x.dataset.qaundo = '1'; document.body.appendChild(x); x.click(); return [state.exp['두부'], state.expEst.includes('두부')]; });
    t.ok(r[0] === ymd(-1) && r[1], `E02 날짜와 어림 표시 ${r}`);
  });
  await step('E03', { expOn: true, sel: ['두부'], exp: { 두부: ymd(-1) } }, async p => {
    const id = await p.evaluate(() => RAMEN.find(x => Object.entries(RSTYLE[x.s].r).some(([role, v]) => v === 2 && RROLE['두부'] === role)).id); await go(p, 'ramen-' + id);
    t.ok(await p.locator('.rchip.mine', { hasText: '두부' }).count() === 0, 'E03 지난 두부를 강조하지 않는다');
  });
  await step('U01', { fs: 3, sel: ['계란', '밥', '간장'] }, async p => { await go(p, 'course'); const w = await p.evaluate(() => [...document.querySelectorAll('[data-cdays]')].map(e => e.getBoundingClientRect().width)); t.ok(w.length === 4 && w.every(x => x >= 40), `U01 ${w}`); }, { w: 320 });
  await step('U02', { serv: 1, sel: ['계란', '밥', '간장'] }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES.find(r => r.name === '계란볶음밥').id)); const li = await p.locator('ol.how li').nth(1).innerText(); t.ok(li.trim().startsWith('1인분이면'), `U02 ${li.slice(0, 40)}`);
  });
  await b.close(); s.close(); t.done();
})();
