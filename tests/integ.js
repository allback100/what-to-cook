// 연결 검사: 화면 이동, 재료 고르기 → 요리 추천 → 상세, 저장값, 알레르기
const { serve, open, reporter, chromium } = require('./lib');
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('integ');
  const { page, errs } = await open(b, { hash: '#ingredients' });
  const view = () => page.locator('#view').innerText();
  // 1 재료 화면
  t.ok(await page.locator('[data-ing]').count() >= 150, '재료 타일 수');
  // 2 재료 하나 켜고 끄기
  const tile = page.locator('[data-ing]:visible').first(); const before = await tile.getAttribute('aria-pressed');
  await tile.click(); const after = await tile.getAttribute('aria-pressed'); t.ok(before !== after, '재료 타일 토글');
  await tile.click();
  // 3 검색 입력
  await page.fill('#addInput', '당근'); await page.waitForTimeout(100);
  const visible = await page.locator('[data-ing]:visible').count(); t.ok(visible >= 1 && visible < 30, '검색 결과 수 ' + visible);
  await page.fill('#addInput', '');
  // 4 요리 목록
  await page.evaluate(() => location.hash = '#recipes'); await page.waitForTimeout(300);
  t.ok((await view()).length > 300, '요리 화면 내용');
  const cards = await page.locator('#view a[href^="#recipe-"], #view [data-go^="recipe-"]').count(); t.ok(cards > 0, '요리 카드 ' + cards);
  // 5 요리 상세 → 뒤로
  const id = await page.evaluate(() => RECIPES[0].id); await page.evaluate(i => location.hash = '#recipe-' + i, id); await page.waitForTimeout(300);
  const dv = await view(); t.ok(dv.includes(await page.evaluate(() => RECIPES[0].name)), '상세에 요리 이름'); t.ok(/만드는|순서|재료/.test(dv), '상세 본문');
  // 6 모든 기본 요리 상세가 오류 없이 그려지는지
  const bad = await page.evaluate(() => { const out = []; for (const r of RECIPES) { try { location.hash = '#recipe-' + r.id; route(); if (document.getElementById('view').innerText.length < 80) out.push(r.name + ' 내용 짧음'); } catch (e) { out.push(r.name + ': ' + e.message); } } return out; });
  t.ok(bad.length === 0, '상세 렌더 실패 ' + bad.slice(0, 5).join(' | '));
  // 7 나머지 화면
  for (const h of ['home', 'search', 'course', 'ramen', 'expiry', 'settings', 'meal', 'shop', 'mine', 'plan']) { await page.evaluate(h => location.hash = '#' + h, h); await page.waitForTimeout(150); t.ok((await view()).length > 30, h + ' 화면 비어 있음'); }
  // 8 저장값
  const ls = await page.evaluate(() => JSON.parse(localStorage.getItem('naengteol-v1') || 'null')); t.ok(ls && typeof ls === 'object', '저장값 있음');
  // 9 알레르기: 계란 알레르기면 주재료에 계란이 든 요리가 추천에서 빠져야 함
  const al = await page.evaluate(() => { state.alnone = false; const names = Object.keys(ALLERGY); const res = {}; for (const a of names) { state.allergy = [a]; const list = ALLERGY[a]; const total = RECIPES.filter(r => r.main.some(n => list.includes(n))).length; const left = RECIPES.filter(fitsAllergy).filter(r => r.main.some(n => list.includes(n))).length; res[a] = [total, left]; } state.allergy = []; return { res, names }; });
  for (const [a, [total, left]] of Object.entries(al.res)) t.ok(left === 0, '알레르기 ' + a + ': 해당 요리 ' + total + '개 중 ' + left + '개가 안 빠짐');
  t.ok(Object.values(al.res).some(([total]) => total > 0), '알레르기 검사가 실제 요리를 대상으로 함'); console.log('  참고: 알레르기 종류', al.names.join(','));
  // 10 나쁜 저장값 복구
  const p2 = await open(b, { hash: '#ingredients' }); await p2.page.evaluate(() => localStorage.setItem('naengteol-v1', '{"fs":"x","sel":"no","fav":5,"plan":3}')); await p2.page.reload(); await p2.page.waitForSelector('#view *');
  t.ok((await p2.page.locator('[data-ing]').count()) > 100, '나쁜 저장값에서도 화면 뜸');
  const real = errs.concat(p2.errs).filter(e => !/ERR_TUNNEL|ERR_CONNECTION|Failed to load resource/.test(e)); t.ok(real.length === 0, '콘솔 오류 ' + real.slice(0, 3).join(' | '));
  t.done(); await b.close(); s.close();
})();
