// 요리 모드 화면: 어떤 단계·화면 크기에서도 '다음 단계/다 만들었어요'가 화면 안에 있고, 타이머가 버튼과 본문을 가리지 않는다
// 기본: 가장 긴 단계 300개 × 화면 6종 + 타이머 3개. ALL=1이면 모든 단계(7,357개)
const { serve, open, reporter, chromium, go, settle, realErr, RICH } = require('./lib');
const SIZE = [[390, 844, 0], [390, 844, 2], [320, 640, 2], [673, 841, 2], [915, 412, 0], [800, 1280, 0], [344, 882, 1], [640, 360, 2]];
const scan = ({ all }) => { const r = { total: 0, hidden: 0, cut: 0, lap: 0, wide: 0, stuck: 0, body: 9999, miss: [] };
  let list = []; RECIPES.forEach(own => own.steps.forEach((s, i) => list.push([{ own, name: own.name, key: own.name, steps: own.steps }, i, s.length]))); EXT.forEach(x => x.m.forEach((s, i) => list.push([{ x, name: x.n, key: 'ext:' + x.s, steps: x.m }, i, s.length])));
  if (!all) list = list.sort((a, b) => b[2] - a[2]).slice(0, 300);
  const box = q => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); };
  for (const [it, i] of list) { COOK.r = it; COOK.i = i; COOK.panel = null; renderCook(); r.total++;
    const b = box('#cook [data-cookmove="1"],#cook [data-cookdone]'), c = box('#cook [data-cookclose]'), bd = document.querySelector('.cook-body'), q = bd.getBoundingClientRect(), d = box('#timers'), why = [];
    if (b.top + b.height / 2 > innerHeight || b.top < 0 || c.top < 0) { r.hidden++; why.push('숨음'); } else if (b.bottom > innerHeight + 1) { r.cut++; why.push('잘림'); }
    if (d.height && (d.bottom > b.top + 1 || d.top < q.bottom - 1)) { r.lap++; why.push('타이머 겹침'); }
    if (bd.scrollWidth > bd.clientWidth + 1) { r.wide++; why.push('옆으로 넘침'); }
    bd.scrollTop = 1e5; const last = bd.querySelector('.cook-in') && bd.querySelector('.cook-in').lastElementChild.getBoundingClientRect(); if (!last || last.bottom > q.bottom + 1) { r.stuck++; why.push('끝까지 못 내려감'); }
    r.body = Math.min(r.body, Math.round(q.height)); if (why.length && r.miss.length < 4) r.miss.push(`${it.key} ${i + 1}단계 ${why}`); }
  return r; };
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('cookmode'), all = !!process.env.ALL; let steps = 0;
  await Promise.all(SIZE.map(async ([w, h, fs]) => { for (const tm of [0, 3]) {
    const { page, ctx, errs } = await open(b, { w, h, mobile: true, state: { ...RICH, fs, serv: 4, allergy: ['밀', '대두', '계란'], theme: fs === 2 ? 'dark' : 'light' } });
    await page.evaluate(async tm => { await loadExt(); openCook(1); for (let i = 0; i < tm; i++) startTimer(600 + i, '김치찌개 ' + (i + 1) + '단계'); }, tm); await settle(page);
    let r; try { r = await page.evaluate(scan, { all: all && !tm }); } catch (e) { t.ok(false, `${w}×${h} 글자 ${fs} 타이머 ${tm}: ${e.message.split('\n')[0]}`); await ctx.close(); continue; } steps += r.total;
    t.ok(!r.hidden && !r.cut, `${w}×${h} 글자 ${fs} 타이머 ${tm}: 버튼 숨음 ${r.hidden} 잘림 ${r.cut} / ${r.total} ${r.miss.join(' · ')}`); t.ok(!r.lap && !r.wide && !r.stuck, `${w}×${h} 글자 ${fs} 타이머 ${tm}: 겹침 ${r.lap} 넘침 ${r.wide} 끝까지 못 내려감 ${r.stuck} ${r.miss.join(' · ')}`);
    t.ok(r.body >= 70, `${w}×${h} 글자 ${fs} 타이머 ${tm}: 본문 높이 ${r.body}px`); t.ok(!realErr(errs).length, realErr(errs)[0]); await ctx.close(); } }));
  // 재현 순서 그대로: 390×844 아주 크게 → 공공 3773 → 전체 단계 → 4단계 → 화면을 밀지 않고 '다음 단계'를 실제로 누른다
  for (const [w, h, fs] of [[390, 844, 2], [320, 640, 2], [915, 412, 0]]) { const { page, ctx } = await open(b, { w, h, mobile: true, timeout: 4000, state: { ...RICH, fs, theme: 'dark' } }); await page.evaluate(() => loadExt()); await go(page, 'ext-3773');
    let err = ''; try { await page.click('[data-cookx="3773"]'); await page.click('[data-cookpanel="steps"]'); await page.click('[data-cookjump="3"]'); await settle(page); await page.waitForTimeout(3000); const q = await page.locator('[data-cookmove="1"]').boundingBox(); await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2); } catch (e) { err = e.message.split('\n')[0]; }
    t.ok(!err && await page.evaluate(() => COOK && COOK.i) === 4, `${w}×${h}: 3773의 4단계에서 다음으로 못 감 ${err}`);
    try { await page.click('[data-cookmove="1"]'); const before = await page.evaluate(() => (state.log['ext:3773'] || []).length); await page.click('[data-cookdone]'); t.ok(await page.evaluate(() => !document.getElementById('cook') && (state.log['ext:3773'] || []).length) === before + 1, `${w}×${h}: 다 만들었어요`); } catch (e) { t.ok(false, `${w}×${h}: 끝까지 못 감 ${e.message.split('\n')[0]}`); } await ctx.close(); }
  // 화면을 돌려도 단계가 남고 버튼이 보인다. 요리 모드를 닫으면 타이머가 제자리로 돌아간다. 위아래로 밀면 단계가 넘어가지 않는다
  { const { page, ctx } = await open(b, { w: 390, h: 844, mobile: true, timeout: 4000, state: { ...RICH } }); await page.evaluate(() => { openCook(1); cookMove(1); startTimer(100, '시험'); });
    for (const [w, h] of [[844, 390], [390, 844], [673, 841]]) { await page.setViewportSize({ width: w, height: h }); await settle(page); const q = await page.evaluate(() => { const r = document.querySelector('[data-cookmove="1"]').getBoundingClientRect(); return [COOK.i, r.bottom <= innerHeight + 1, r.top > 0]; }); t.ok(q[0] === 1 && q[1] && q[2], `${w}×${h}로 바꿨을 때 ${q}`); }
    const swipe = (x0, y0, x1, y1) => page.evaluate(([x0, y0, x1, y1]) => { const o = document.getElementById('cook'), T = (x, y) => new Touch({ identifier: 1, target: o, clientX: x, clientY: y }); o.dispatchEvent(new TouchEvent('touchstart', { touches: [T(x0, y0)], changedTouches: [T(x0, y0)], bubbles: true })); o.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [T(x1, y1)], bubbles: true })); return COOK.i; }, [x0, y0, x1, y1]);
    t.ok(await swipe(200, 600, 130, 200) === 1, '위로 밀어 읽는데 다음 단계로 넘어감'); t.ok(await swipe(300, 400, 150, 410) === 2, '옆으로 밀면 다음 단계'); 
    await page.click('[data-cookclose]'); t.ok(await page.evaluate(() => document.getElementById('timers').parentElement === document.body && document.querySelectorAll('.timer').length === 1), '닫은 뒤 타이머'); await ctx.close(); }
  console.log(`  참고: 잰 단계 ${steps}개`); t.done(); await b.close(); s.close();
})();
