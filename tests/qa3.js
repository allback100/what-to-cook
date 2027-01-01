// 3차 점검(GPT) 12건(G01~G12)과 폴드 화면(F01)
const { serve, open, reporter, chromium, go, RICH } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('qa3');
  const jobs = [], step = (n, st, f, o = {}) => jobs.push(async () => { let c; try { c = await open(b, { state: { whoSet: true, ...st }, timeout: 6000, ...o }); await f(c.page); } catch (e) { t.ok(false, `${n}: 중단 ${e.message.split('\n')[0]}`); } if (c) await c.ctx.close(); });
  const ymd = d => { const x = new Date(Date.now() + d * 864e5); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const hurt = p => p.evaluate(() => { window.__set = Storage.prototype.setItem; window.__del = Storage.prototype.removeItem; Storage.prototype.setItem = Storage.prototype.removeItem = () => { throw new Error('quota'); }; });
  const heal = p => p.evaluate(() => { Storage.prototype.setItem = window.__set; Storage.prototype.removeItem = window.__del; });

  step('G01', {}, async p => {
    const r = await p.evaluate(d => { const c = clean({ custom: ['수제요구르트'], sel: ['양파'], exp: { 수제요구르트: d }, expEst: ['수제요구르트'] }); return [c.custom.join(), c.exp['수제요거트'], c.expEst.join()]; }, ymd(-2));
    t.ok(r.join('|') === `수제요거트|${ymd(-2)}|수제요거트`, 'G01 이름과 날짜를 함께 옮긴다 ' + r);
    const k = await p.evaluate(d => { state.custom = ['수제요구르트']; state.exp['수제요구르트'] = d; const f = snap(); undoTo(f)(); return state.custom.join() + '|' + state.exp['수제요구르트']; }, ymd(-2));
    t.ok(k === `수제요구르트|${ymd(-2)}`, 'G01 되돌리기는 그대로 ' + k);
  });
  step('G09', { allergy: ['우유'], sel: ['양파'] }, async p => {
    await go(p, 'settings'); await p.evaluate(() => localStorage.setItem(BK_OLD, JSON.stringify({ when: '1월 1일 00:00', data: { ...keepOf(), allergy: ['계란'] } }))); await hurt(p);
    await p.evaluate(() => { const x = document.createElement('button'); x.dataset.bk = 'undo'; document.getElementById('view').appendChild(x); x.click(); });
    const e = await p.innerText('#saveErr'); t.ok(/알레르기 설정\(우유\)/.test(e), 'G09 지금 설정으로 알린다 ' + e.slice(0, 90)); await heal(p);
  });
  step('G02', { allergy: ['계란'], sel: ['밥', '대파'], fav: ['계란볶음밥'] }, async p => { await go(p, 'recipe-' + await p.evaluate(() => RECIPES.find(r => r.name === '계란볶음밥').id)); t.ok(!/만 더 있으면|주재료가 모두/.test(await p.innerText('.hero-b')), 'G02 상세에 사라고 하지 않는다'); });
  step('G03', { allergy: ['계란'] }, async p => {
    const r = await p.evaluate(() => [['유정란', '구운란', '훈제란', '맥반석란', '대란 30구', '특란'].filter(n => !alName(n, '계란')), ['명란', '명란젓', '알탕'].filter(n => alName(n, '계란'))]);
    t.ok(!r[0].length && !r[1].length, 'G03 계란 상품 이름 ' + JSON.stringify(r));
  });
  step('G04', { sel: ['미역', '두유'] }, async p => { const r = await p.evaluate(async () => { await loadExt(); return EXT.filter(x => !x.i.length).length; }); await go(p, 'recipes'); await p.evaluate(() => document.querySelectorAll('[data-ext],[data-extmore]').forEach(x => x.click())); t.ok(r > 0 && !/재료 0개 중/.test(await p.innerText('#view')) && !(await p.evaluate(() => extMatches().some(m => !m.x.i.length))), 'G04 재료 목록이 빈 요리를 추천하지 않는다'); });
  step('G05', { sel: ['두부', '양파'], exp: { 두부: ymd(-3) }, shop: [{ n: '두부', from: '', b: true }], expOn: true }, async p => {
    const r = await p.evaluate(() => { const c = a => { const x = document.createElement('button'); x.setAttribute(a, '1'); document.getElementById('view').appendChild(x); x.click(); }; c('data-stock'); dropIngs(['두부']); qaMsg = null; qaPut(['두부']); c('data-qaundo'); return [state.sel.includes('두부'), state.exp['두부'] || '']; });
    t.ok(!r[0] && !r[1], 'G05 되돌리면 없던 재료는 없다 ' + r);
  });
  step('G05b', { sel: ['두부', '양파'], exp: { 두부: ymd(-3) }, expOn: true }, async p => {
    const r = await p.evaluate(() => { qaPut(['두부']); const x = document.createElement('button'); x.dataset.qaundo = '1'; document.getElementById('view').appendChild(x); x.click(); return [state.sel.includes('두부'), state.exp['두부']]; }); t.ok(r[0] && r[1] === ymd(-3), 'G05 옛 날짜 되돌리기는 그대로 된다 ' + r);
  });
  step('G06', {}, async p => {
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', localStorage.getItem(TKEY)); }); await p.addInitScript(() => { if (!localStorage.getItem('__t')) return; const S = Storage.prototype; window.__set = S.setItem; window.__del = S.removeItem; S.setItem = S.removeItem = () => { throw new Error('quota'); }; });
    await p.reload(); await p.waitForFunction(() => TIMERS.length === 1); await p.evaluate(() => { TIMERS = []; renderTimers(); });
    t.ok(/취소한 타이머/.test(await p.innerText('#timers')), 'G06 지우지 못했다고 알린다'); await heal(p); await p.waitForTimeout(1300);
    t.ok(await p.evaluate(() => !localStorage.getItem(TKEY)) && !(await p.innerText('#timers')).trim(), 'G06 저장되면 지우고 알림도 없앤다');
  });
  step('G07', { sel: ['김치'], fs: 3 }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES[0].id)); await p.click('.startcook'); await hurt(p); await p.evaluate(() => { startTimer(600, '첫 번째'); startTimer(700, '두 번째'); startTimer(800, '세 번째'); cookFit(); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const box = document.querySelector('#timers'), w = box.querySelector('.twarn'), q = () => { const x = w.getBoundingClientRect(); return x.left >= 0 && x.right <= innerWidth && x.top >= 0 && x.bottom <= innerHeight && x.width > 40; }; const a = q(); box.scrollLeft = 9999; return [a, q(), w.innerText]; });
    t.ok(r[0] && r[1] && /저장 안 됨/.test(r[2]), 'G07 넘겨도 경고가 보인다 ' + JSON.stringify(r)); await heal(p);
  }, { w: 360, h: 320 });
  step('G08', {}, async p => { const r = await p.evaluate(async () => { await loadExt(); const g = q => { findQ = q; const f = findAll(); return [...f.own.map(x => x.m.r.name), ...f.ext.map(x => x.k.x.n)]; }; const n = '두부달걀덮밥'; return [[...RECIPES.map(r => r.name), ...EXT.map(x => x.n)].includes(n), ...['ㄷㅂㄷㄱㄷㅂ', '두부달', '두부달걀덮밥', '두부계란덮밥'].map(q => g(q).includes(n))]; }); t.ok(r.every(Boolean), 'G08 원래 이름과 바꾼 이름 모두 찾는다 ' + r); });
  step('G10', { allergy: ['견과류'], age: 1 }, async p => { const r = await p.evaluate(async () => { await loadExt(); findQ = '김치찌개'; const f = findAll(); viewSearch(); findQ = '김치찌개'; renderFind(); return [f.hid, f.hidAl, document.getElementById('findOut') ? document.querySelector('#findOut .hint').innerText : '']; }); t.ok(r[0] > 0 && r[1] === 0 && /나이에 맞지 않는/.test(r[2]) && !/그라놀라|알레르기/.test(r[2]), 'G10 나이로만 뺀 것 ' + r); });
  step('G11', { sel: ['두부'], exp: { 두부: ymd(-1) }, expOn: false }, async p => { await go(p, 'settings'); const x = await p.innerText('#view'); t.ok(/지금은 꺼져 있어 날짜가 지난 재료/.test(x) && !/아래 알림 설정/.test(x), 'G11 없는 설정을 가리키지 않는다'); });
  step('G12', { serv: 1, sel: ['계란', '밥', '대파'] }, async p => { await go(p, 'recipe-' + await p.evaluate(() => RECIPES.find(r => r.name === '계란볶음밥').id)); t.ok(/각 단계 바로 위에/.test(await p.innerText('#view')), 'G12 안내와 자리가 같다'); });
  // 4차 점검(GPT) H03~H15
  step('H03', { allergy: ['계란'] }, async p => { const r = await p.evaluate(() => [['대란(30구)', '특란(10구)', '[무항생제]대란 15구', '왕란/10구'].filter(n => !alName(n, '계란')), ['명란(백명란)', '대란치즈'].filter(n => alName(n, '계란'))]); t.ok(!r[0].length && !r[1].length, 'H03 ' + JSON.stringify(r)); });
  step('H04', { sel: ['미역', '두유'] }, async p => { await p.evaluate(() => loadExt()); await go(p, 'ext-217'); const a = await p.innerText('.hero-b'); const c = await p.evaluate(() => extCard(scoreExt(EXT.find(x => x.s === 217), myIngs().mine, myIngs().cus))); t.ok(!/0개 중|때문에 추천/.test(a + c), 'H04 빈 목록은 세지 않는다 ' + a.slice(0, 80)); });
  step('H07', { sel: ['김치'] }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES[0].id)); await p.click('.startcook'); await hurt(p); await p.evaluate(() => { for (let i = 0; i < 6; i++) startTimer(600 + i, '타이머 ' + i); cookFit(); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const b = document.querySelector('#timers'), w = b.querySelector('.twarn'), q = () => { const x = w.getBoundingClientRect(), y = b.getBoundingClientRect(); return x.top >= y.top - 1 && x.bottom <= y.bottom + 1 && x.height > 20; }; const a = q(); b.scrollTop = 9999; return [document.getElementById('cook').classList.contains('low'), b.scrollTop > 0, a, q()]; }); t.ok(!r[0] && r[1] && r[2] && r[3], 'H07 보통 높이에서도 경고가 늘 보인다 ' + r); await heal(p);
  });
  step('H10', { allergy: ['계란'] }, async p => { const r = await p.evaluate(async () => { await loadExt(); viewSearch(); findQ = '계란볶음밥'; renderFind(); return [findAll().hidAl, document.querySelector('#findOut .hint').innerText]; }); t.ok(r[0] > 0 && !/그라놀라/.test(r[1]) && /알레르기에 맞지 않는/.test(r[1]), 'H10 ' + r); });
  step('H13', {}, async p => {
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', '1'); }); await p.addInitScript(() => { if (!localStorage.getItem('__t')) return; const g = Storage.prototype.getItem; window.__get = g; Storage.prototype.getItem = function (k) { if (k === 'naengteol-timers') throw new Error('read'); return g.call(this, k); }; });
    await p.reload(); await p.waitForSelector('#view *'); await p.waitForTimeout(700); const a = await p.evaluate(() => [TIMERS.length, !!__get.call(localStorage, TKEY)]); await p.evaluate(() => { Storage.prototype.getItem = window.__get; }); await p.waitForTimeout(1200); t.ok(a[0] === 0 && a[1], 'H13 못 읽어도 지우지 않는다 ' + a); t.ok(await p.evaluate(() => TIMERS.length === 1 && TIMERS[0].label === '국'), 'H13 다시 읽어 이어 센다');
  });
  step('H14', { sel: ['김치'], fit: false }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES[0].id)); await p.click('.startcook'); await hurt(p); await p.evaluate(() => { startTimer(600, '하나'); startTimer(700, '둘'); cookFit(); }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => [document.getElementById('cook').className, Math.round(document.querySelector('.twarn').getBoundingClientRect().width)]); t.ok(/flatland/.test(r[0]) && r[1] < 120, 'H14 가로 화면 경고 너비 ' + r); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/warn-flat.png`, timeout: 20000 }); await heal(p);
  }, { w: 360, h: 320 });
  step('H15', { allergy: ['계란'], shop: [{ n: '계란', from: '', b: false }] }, async p => { t.ok(await p.evaluate(() => { shopAlSend = true; bkReset(); return shopAlSend; }) === false, 'H15 백업을 불러오면 함께 보내기를 끈다'); });
  // 5차 점검(GPT) I03~I20
  step('I03', { allergy: ['계란'] }, async p => { const r = await p.evaluate(() => [['무항생제대란(30구)', '무항생제특란(10구)', '동물복지대란', '대란한판', '특란 한판'].filter(n => !alName(n, '계란')), ['명란', '토란', '알란', '대란치즈'].filter(n => alName(n, '계란'))]); t.ok(!r[0].length && !r[1].length, 'I03 앞말이 붙은 계란 ' + JSON.stringify(r)); });
  for (const n of [1, 2]) step('I13', {}, async p => {
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', '1'); });
    await p.addInitScript(n => { if (!localStorage.getItem('__t')) return; const g = Storage.prototype.getItem; let left = n; Storage.prototype.getItem = function (k) { if (k === 'naengteol-timers' && left-- > 0) throw new Error('read'); return g.call(this, k); }; }, n);
    await p.reload(); await p.waitForFunction(() => TIMERS.length === 1); const a = await p.innerText('#timers .t-t'); await p.waitForFunction(a => document.querySelector('#timers .t-t').innerText !== a, a).catch(() => {}); const c = await p.innerText('#timers .t-t'); t.ok(a !== c, `I13 ${n}번 못 읽어도 시간이 간다 ${a} → ${c}`);
  });
  step('I15', { allergy: ['계란'] }, async p => {
    await go(p, 'settings'); const r = await p.evaluate(() => { const out = [], c = (k, v) => { shopAlSend = true; const x = document.createElement('button'); x.dataset[k] = v; document.getElementById('view').appendChild(x); x.click(); out.push(shopAlSend); }; c('allergy', '우유'); c('algall', '1'); c('alclr', '1'); shopAlSend = true; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('data-alnone', ''); document.getElementById('view').appendChild(i); i.click(); out.push(shopAlSend); return out; });
    t.ok(r.length === 4 && !r.includes(true), 'I15 알레르기를 바꾸면 함께 보내기를 끈다 ' + r);
  });
  step('I16', { memo: { 계란말이: '비밀 메모' } }, async p => {
    await go(p, 'recipe-' + await p.evaluate(() => RECIPES.find(r => r.name === '계란말이').id));
    const q = () => p.evaluate(() => [document.querySelector('[data-sharememo]').checked, currentShare().text.includes('비밀 메모')].join());
    const a = await q(); await p.evaluate(() => document.querySelector('[data-sharememo]').click()); const c = await q(); await p.evaluate(() => route()); const d = await q(); await p.evaluate(() => document.querySelector('[data-sharememo]').click()); const e = await q();
    t.ok([a, c, d, e].join('|') === 'false,false|true,true|true,true|false,false', 'I16 체크와 보내는 글이 늘 같다 ' + [a, c, d, e].join('|'));
  });
  step('I17', {}, async p => {
    const r = await p.evaluate(([x, y]) => [[x, y], [y, x]].map(([a, c]) => { const o = clean({ sel: ['요거트'], custom: ['그릭요구르트'], exp: { 요거트: a, 그릭요구르트: c }, expEst: ['요거트'] }); return [o.exp['요거트'], o.expEst.join()].join(); }), [ymd(20), ymd(-2)]);
    t.ok(r[0] === ymd(-2) + ',' && r[1] === ymd(-2) + ',요거트', 'I17 합치면 이른 날짜를 남긴다 ' + r.join(' | '));
  });
  const wipeAll = p => p.evaluate(() => { const x = document.createElement('button'); x.dataset.reset = 'yes'; document.getElementById('view').appendChild(x); x.click(); });
  step('I18', { sel: ['두부'], allergy: ['계란'] }, async p => {
    await go(p, 'settings'); await p.evaluate(() => { bkPending = bkParse(backupJson()); bkRender(); }); const a = await p.locator('.bkok').count(); await wipeAll(p); await go(p, 'settings');
    t.ok(a === 1 && await p.locator('.bkok').count() === 0 && await p.evaluate(() => bkPending === null && !state.allergy.length), 'I18 초기화하면 보던 백업도 버린다');
  });
  step('I19', {}, async p => {
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', '1'); }); await p.addInitScript(() => { if (!localStorage.getItem('__t')) return; const g = Storage.prototype.getItem; window.__get = g; Storage.prototype.getItem = function (k) { if (k === 'naengteol-timers') throw new Error('read'); return g.call(this, k); }; });
    await p.reload(); await p.waitForSelector('#view *'); await go(p, 'settings'); await wipeAll(p); await p.evaluate(() => { Storage.prototype.getItem = window.__get; }); await p.waitForTimeout(1300);
    t.ok(await p.evaluate(() => TIMERS.length === 0 && localStorage.getItem(TKEY) === null), 'I19 초기화한 타이머는 살아나지 않는다');
  });
  // 6차 점검(GPT) J18·J19·J21
  step('J18', { allergy: ['계란'] }, async p => {
    await go(p, 'settings'); const txt = await p.evaluate(() => { const R = FileReader.prototype.readAsText; FileReader.prototype.readAsText = function (f) { window.__late = () => R.call(this, f); }; return backupJson(); });
    await p.setInputFiles('#bkFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await wipeAll(p); await p.evaluate(() => window.__late()); await p.waitForTimeout(400);
    t.ok(await p.evaluate(() => bkPending === null), 'J18 초기화 뒤 늦게 읽힌 백업은 버린다');
    await go(p, 'settings'); await p.setInputFiles('#bkFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(txt) }); await p.evaluate(() => window.__late()); await p.waitForSelector('.bkok'); t.ok(true, 'J18 새로 고른 파일은 읽는다');
  });
  step('J19', {}, async p => {
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', String(TIMERS[0].id)); }); await p.addInitScript(() => { if (!localStorage.getItem('__t')) return; const g = Storage.prototype.getItem; window.__get = g; Storage.prototype.getItem = function (k) { if (k === 'naengteol-timers') throw new Error('read'); return g.call(this, k); }; });
    await p.reload(); await p.waitForSelector('#view *'); await go(p, 'settings'); await p.evaluate(() => { window.__sent = []; window.ReactNativeWebView = { postMessage: m => window.__sent.push(m) }; }); await wipeAll(p);
    await p.evaluate(() => startTimer(500, '새것')); await p.evaluate(() => { Storage.prototype.getItem = window.__get; }); await p.waitForTimeout(1300);
    const r = await p.evaluate(() => [window.__sent.filter(m => /timer:cancel/.test(m)).map(m => JSON.parse(m).id).join() === localStorage.getItem('__t'), TIMERS.map(t => t.label).join(), JSON.parse(localStorage.getItem(TKEY)).map(t => t.label).join()]);
    t.ok(r.join('|') === 'true|새것|새것', 'J19 읽히는 대로 옛 알림만 끄고 새 타이머는 둔다 ' + r);
  });
  step('L23', {}, async p => {   // 5차 19·22·23: 못 읽은 채 초기화해도 바로 지우고, 새 타이머는 바로 저장한다
    await p.evaluate(() => { startTimer(600, '국'); localStorage.setItem('__t', '1'); }); await p.addInitScript(() => { if (!localStorage.getItem('__t')) return; const g = Storage.prototype.getItem; window.__get = g; Storage.prototype.getItem = function (k) { if (k === 'naengteol-timers') throw new Error('read'); return g.call(this, k); }; });
    await p.reload(); await p.waitForSelector('#view *'); await go(p, 'settings'); await wipeAll(p);
    t.ok(await p.evaluate(() => window.__get.call(localStorage, TKEY) === null && !tick), 'L22 못 읽어도 바로 지우고 멈춘다');
    await p.evaluate(() => { startTimer(500, '새것'); localStorage.removeItem('__t'); }); await p.reload(); await p.waitForSelector('#view *');
    const r = await p.evaluate(() => TIMERS.map(t => t.label).join()); t.ok(r === '새것', 'L23 읽기가 돌아오기 전에 닫아도 새 타이머는 남는다 ' + r);
  });
  step('M19', {}, async p => {   // 6차: 예전에 멈춰 둔 타이머를 이어도 알림 번호를 적는다
    await p.evaluate(() => { startTimer(600, '국'); document.querySelector('[data-tpause]').click(); sessionStorage.clear(); }); await p.reload(); await p.waitForFunction(() => TIMERS.length === 1);
    const r = await p.evaluate(() => { const sent = []; window.ReactNativeWebView = { postMessage: m => sent.push(JSON.parse(m)) }; const id = String(TIMERS[0].id); document.querySelector('[data-tpause]').click(); TIMERS = []; tSaved = null; const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k === TKEY) throw new Error('read'); return g.call(this, k); }; const x = document.createElement('button'); x.dataset.reset = 'yes'; document.getElementById('view').appendChild(x); x.click(); Storage.prototype.getItem = g; const of = t => sent.filter(m => m.type === t); return [of('timer:start').length, of('timer:start')[0].id === id && of('timer:start')[0].seconds >= 595, of('timer:cancel').map(m => m.id).join() === id]; });
    t.ok(r.join() === '1,true,true', 'M19 이은 타이머도 초기화할 때 알림을 끈다 ' + r);
  });
  step('L24', { sel: ['양파'] }, async p => {
    await go(p, 'shop'); const add = v => p.evaluate(v => { document.getElementById('shopAdd').value = v; document.getElementById('shopForm').requestSubmit(); }, v);
    await add('프라이 후라이'); await add('프라이'); const a = await p.evaluate(() => state.shop.map(x => x.n).join());
    await p.evaluate(() => document.querySelector('[data-unshop]').click()); t.ok(a === '후라이' && await p.evaluate(() => state.shop.length === 0), 'L24 직접 쓴 이름도 한 번만 담기고 지워진다 ' + a);
  });
  step('J21', {}, async p => { await hurt(p); await wipeAll(p); await p.waitForTimeout(700); t.ok(!(await p.innerText('#timers')).trim() && await p.evaluate(() => !tick), 'J21 타이머가 없었으면 타이머 경고도 없다'); await heal(p); });
  // 무작위 시험에서 찾은 것: 공공데이터 레시피의 '달걀'을 담으면 다시 열 때 이름이 바뀌어 '담음'이 풀렸다
  step('K01', { sel: ['양파'] }, async p => {
    const r = await p.evaluate(async () => {
      await loadExt(); const x = EXT.find(x => x.i.includes('달걀')); location.hash = 'ext-' + x.s; await new Promise(r => setTimeout(r, 300)); const out = [];
      document.querySelector('[data-shop="달걀"]').click(); out.push(state.shop.map(x => x.n).join() === clean(JSON.parse(JSON.stringify(state))).shop.map(x => x.n).join(), !!document.querySelector('[data-unshop="달걀"]'));
      document.querySelector('[data-unshop="달걀"]').click(); out.push(state.shop.length); document.querySelector('[data-shopall]').click(); out.push(inShop('달걀'), state.shop.some(x => x.n === '달걀')); return out;
    });
    t.ok(r.join() === 'true,true,0,true,false', 'K01 담은 이름이 다시 열어도 같다 ' + r);
  });
  step('I20', { sel: ['양파'], recent: ['연어', '두부'] }, async p => {
    const r = await p.evaluate(() => { qaPut(['연어', '대파']); const a = state.recent.join(); const x = document.createElement('button'); x.dataset.qaundo = '1'; document.getElementById('view').appendChild(x); x.click(); return [a, state.recent.join(), state.sel.join()]; }); t.ok(r[1] === '연어,두부' && r[2] === '양파', 'I20 최근 재료도 되돌린다 ' + r.join(' | '));
  });
  for (const [w, h] of [[673, 841], [720, 900]]) for (const pl of [['계란말이'], []]) step('F01', { ...RICH, plan: Array(7).fill(pl) }, async p => { await go(p, 'home'); const r = await p.evaluate(() => [!!document.querySelector('.hplan'), document.querySelector('.pact .cta').getBoundingClientRect().bottom, document.getElementById('topnav').getBoundingClientRect().top].map(Number).map(Math.round)); t.ok(!!r[0] === !!pl.length && r[1] <= r[2], `F01 ${w}×${h} 식단이 ${pl.length ? '있어도' : '없어도'} 버튼이 보인다 ${r}`); const a = await p.evaluate(() => ['.pickart .art', '.pickart'].map(q => Math.round(document.querySelector(q).getBoundingClientRect().height))); t.ok(a[0] > 100 && Math.abs(a[0] - a[1]) < 3, `F01 그림이 칸을 채운다 ${a}`); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/fold-${w}.png`, timeout: 20000 }); }, { w, h, mobile: false });
  // 7차 점검(GPT) 25~28번
  step('N25', { sel: ['양파'], custom: ['고래밥'], allergy: ['우유'], exp: { 양파: ymd(3) }, shop: [{ n: '우유', from: '', b: false }] }, async p => {
    await p.addInitScript(() => { delete Object.hasOwn; }); await p.reload(); await p.waitForSelector('#view *');
    const r = await p.evaluate(() => [typeof Object.hasOwn, state.custom.join(), state.allergy.join(), state.exp['양파'], JSON.parse(localStorage.getItem('naengteol-v1')).custom.join(), !!document.querySelector('#view h2')]);
    t.ok(r.join('|') === `undefined|고래밥|우유|${ymd(3)}|고래밥|true`, 'N25·N26 옛 브라우저에서도 저장 내용이 그대로이고 첫 화면이 열린다 ' + r);
    await p.addInitScript(() => localStorage.setItem('naengteol-v1', '{깨진 글')); await p.reload(); await p.waitForSelector('#view *'); t.ok(await p.evaluate(() => localStorage.getItem('naengteol-v1')) === '{깨진 글', 'N25 못 읽은 저장 내용을 켜자마자 덮어쓰지 않는다');
  });
  step('N27', {}, async p => { const w = async x => { await p.setViewportSize({ width: x, height: 900 }); const want = x > 1010 ? '2' : null; await p.waitForFunction(v => document.documentElement.getAttribute('data-wide') === v, want, { timeout: 3000 }).catch(() => {}); return p.evaluate(() => document.documentElement.getAttribute('data-wide')); }; const r = [await w(1020), await w(1000), await w(1020)]; t.ok(r.join('|') === '2||2', 'N27 폭이 조금만 바뀌어도 두 칸·한 칸이 맞게 바뀐다 ' + r); }, { w: 1020, h: 900 });
  for (const [w, h] of [[1024, 768], [390, 800]]) step('N28', {}, async p => { await go(p, 'settings');
    for (const q of ['[data-setfs="2"]', '[data-setth="dark"]', '[data-tmax="15"]']) { await p.click(q); await p.waitForTimeout(100); const r = await p.evaluate(q => { const f = document.querySelector(q), b = f.getBoundingClientRect(); return [document.activeElement === f, b.top >= 0, b.bottom <= document.getElementById('topnav').getBoundingClientRect().top + 1]; }, q); t.ok(r.every(Boolean), `N28 ${w} ${q} 고른 단추가 초점을 지키고 화면에 보인다 ${r}`); } }, { w, h });
  // 9차 점검(GPT) 1~4번
  step('P01', {}, async p => { await p.evaluate(() => { for (let i = 0; i < 13; i++) startTimer(600, '타이머' + i); }); await p.reload(); await p.waitForSelector('#view *'); const n = await p.evaluate(() => TIMERS.length); t.ok(n === 13, 'P01 타이머 13개를 켜고 다시 열어도 모두 남는다 ' + n); });
  step('P02', { expOn: true, expNoti: true }, async p => {
    const r = await p.evaluate(() => { state.custom = []; for (let i = 0; i < 16; i++) { state.custom.push('재료' + i); state.exp['재료' + i] = addDays(todayStr(), 2 + i * 2); } const n = expNotices().length;
      let fail = true; const sent = []; window.__APP_CAN_EXPIRY = true; window.ReactNativeWebView = { postMessage: m => { if (fail) throw Error('x'); const j = JSON.parse(m); if (j.type === 'expiry:sync') sent.push(j.items.length); } };
      notiSync(); fail = false; notiSync(); notiSync(); return [n, sent.join()]; });
    t.ok(r.join('|') === '32|32', 'P02 이틀 간격 재료 16개도 모두 예약하고, P03 못 보낸 알림은 한 번만 다시 보낸다 ' + r);
  });
  step('P04', { expOn: true, sel: ['두부'], exp: { 두부: ymd(1) } }, async p => { await go(p, 'expiry'); const tx = () => p.evaluate(() => document.querySelector('[data-exprow="두부"] small').textContent); const a = await tx();
    await p.evaluate(() => { const D = Date; window.Date = class extends D { constructor(...x) { super(...(x.length ? x : [D.now() + 864e5])); } static now() { return D.now() + 864e5; } }; document.getElementById('expQ').value = '두'; document.dispatchEvent(new Event('visibilitychange')); }); t.ok(await p.evaluate(() => document.getElementById('expQ').value) === '두', 'P05 날이 바뀌어도 쓰던 글은 남는다');
    await p.evaluate(() => { document.getElementById('expQ').value = ''; document.dispatchEvent(new Event('visibilitychange')); }); const b = await tx(); t.ok(/D-1/.test(a) && /오늘까지/.test(b), 'P04 날이 바뀐 뒤 돌아오면 남은 날을 새로 보여준다 ' + [a, b]); });
  await Promise.all([0, 1].map(async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
  t.done(); await b.close(); s.close();
})();
