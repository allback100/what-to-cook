// 검색: 재료(이름·동의어·초성·알레르기 낱말)와 요리 찾기(이름·재료·초성·공공데이터·알레르기 제외)
const { serve, open, reporter, chromium, realErr } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('search_syn');
  const { page, errs } = await open(b, { hash: '#ingredients', state: { whoSet: true, sel: ['두부', '김치'] } });
  const ing = q => page.evaluate(q => { const i = document.getElementById('addInput'); i.value = q; filterTiles(q); return [...new Set([...document.querySelectorAll('section[data-g]:not([hidden]) .tile[data-ing]:not([hidden])')].map(e => e.dataset.ing))]; }, q);
  for (const [q, want, not] of [['계란', '계란', '두부'], ['달걀', '계란', ''], ['양송', '버섯', ''], ['ㄷㅂ', '두부', '김치'], ['ㄱㅊ', '김치', '두부'], ['밀', '밀가루', '메밀면'], ['당근', '당근', '감자']]) { const r = await ing(q); t.ok(r.includes(want), `재료 '${q}' → ${want} 없음 (${r.slice(0, 6)})`); if (not) t.ok(!r.includes(not), `재료 '${q}'에 ${not}가 나옴`); }
  t.ok((await ing('김')).length < 12, "재료 '김' 결과가 너무 많음"); t.ok((await ing('없는재료')).length === 0, '없는 재료');
  t.ok((await ing('')).length > 0, '검색 지우면 다시 보임');
  const dup = await page.evaluate(() => { const i = document.getElementById('addInput'); i.value = 'ㄷㅂ'; document.getElementById('addForm').requestSubmit(); return state.custom; }); t.ok(!dup.length, '초성이 재료로 추가됨 ' + dup);
  await page.evaluate(async () => { await loadExt(); location.hash = '#search'; }); await page.waitForSelector('#findOut .card');
  const find = q => page.evaluate(q => { findQ = q; findCat = ''; const r = findAll(); return { own: r.own.map(x => x.m.r.name), ext: r.ext.map(x => x.k.x.n), hid: r.hid }; }, q);
  for (const [q, want] of [['김치찌개', '김치찌개'], ['ㄱㅊㅉㄱ', '김치찌개'], ['두부 김치', '김치찌개'], ['계란 말이', '계란말이'], ['달걀말이', '계란말이']]) { const r = await find(q); t.ok(r.own.includes(want), `찾기 '${q}' → ${want} 없음 (${r.own.slice(0, 5)})`); }
  t.ok((await find('김치찌개')).own[0] === '김치찌개', '이름이 같은 요리가 맨 앞'); t.ok((await find('연어')).ext.length > 0, '공공데이터 레시피도 찾음');
  t.ok((await find('')).own.length > 100, '검색 전에는 전체 요리'); t.ok(!(await find('ㅁㄴㅇㄹㅎ')).own.length, '없는 초성');
  // 알레르기: 주재료에 든 앱 요리와 재료에 든 공공데이터 요리는 나오지 않는다
  const al = await page.evaluate(() => { state.allergy = ['계란' in ALLERGY ? '계란' : Object.keys(ALLERGY)[0]]; const bl = ALLERGY[state.allergy[0]]; findQ = '계란'; const r = findAll(); const out = { a: state.allergy[0], own: r.own.filter(x => x.m.r.main.some(n => bl.includes(n))).length, ext: r.ext.filter(x => x.k.x.i.some(g => bl.includes(normI(g)))).length, hid: r.hid }; state.allergy = []; return out; });
  t.ok(al.own === 0 && al.ext === 0 && al.hid > 0, `알레르기 ${al.a}: 앱 ${al.own} 공공 ${al.ext} 뺀 수 ${al.hid}`);
  // 화면에 태그가 그대로 들어가지 않는지
  await page.fill('#findQ', '<img src=x onerror=window.__x=1>'); await page.waitForTimeout(250); t.ok(!(await page.evaluate(() => window.__x)), '검색어 태그 실행'); 
  t.ok(!realErr(errs).length, realErr(errs).join('|')); t.done(); await b.close(); s.close();
})();
