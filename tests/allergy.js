// 알레르기: 추천·찾기·카드·상세·식단·장보기·라면·요리 모드·공유가 같은 판정을 쓰는지 (화면에 보이는 것으로 검사)
const { serve, open, reporter, chromium, go, settle, realErr } = require('./lib');
const SEA = ['간장', '소금', '설탕', '식용유', '참기름', '고춧가루', '고추장', '후추'];
const BASE = { whoSet: true, custom: [] };
(async () => {
  const s = await serve(), b = await chromium.launch(), R = reporter('allergy');
  const start = async (allergy, sel, extra = {}) => { const o = await open(b, { state: { ...BASE, allergy, sel: [...sel, ...SEA], ...extra } }); await o.page.evaluate(() => loadExt()); return o; };
  const find = async (page, q) => { await go(page, 'search'); await page.fill('#findQ', q); await page.evaluate(async () => { await loadExt(); clearTimeout(renderFind.t); renderFind(); }); for (;;) { const m = page.locator('[data-findmore]'); if (!await m.count()) break; await m.click(); } return page.evaluate(() => [...document.querySelectorAll('#findOut .card')].map(c => ({ go: c.dataset.go, t: c.innerText }))); };
  const body = (page, sel) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText : ''; }, sel);

  // 1) 공공 요리: 순서에만 적힌 재료도 찾기·추천에서 빠진다 (원본 재료 목록이 비었거나 빠진 것)
  const SURE = { 계란: [566, 691, 799, 834, 400, 803, 948, 1049, 1107, 3223], 우유: [587, 613, 799, 916, 3196, 3568], 대두: [315, 691, 692, 789, 791, 831, 832, 839, 940, 985], 돼지고기: [379, 692, 3077, 375, 485, 3268], 닭고기: [596, 799], 생선: [691, 240, 366, 428, 871, 1042],
    토마토: [587, 692, 917], 갑각류: [217, 3364], 오징어: [217], 조개류: [283, 779, 553, 874, 886], 견과류: [872], 메밀: [1003], 밀: [347, 373, 396, 510, 692, 799, 880, 1000, 1083, 3265], 소고기: [339, 444, 468, 3462] };
  // 글자만 같은 말: 이 요리는 이 알레르기 때문에 빠지면 안 된다
  const FALSE = { 대두: [21, 77, 241, 451, 1023, 3688], 조개류: [294, 255, 453], 돼지고기: [801, 815, 828], 견과류: [3234, 3573], 우유: [2987], 소고기: [723] };
  for (const [a, ids] of Object.entries(SURE)) {
    const { ctx, page, errs } = await start([a], ['두부', '감자', '버섯', '양파', '밥']);
    const seen = await page.evaluate(ids => { const m = extMatches().map(x => x.x.s); return ids.filter(i => m.includes(i)); }, ids);
    R.ok(!seen.length, `${a} 알레르기인데 추천에 남은 공공 요리 ${seen}`);
    const left = []; for (const id of ids) { const n = await page.evaluate(i => EXT.find(x => x.s === i).n, id); const l = await find(page, n); if (l.some(c => c.go === 'ext-' + id)) left.push(id); }
    R.ok(!left.length, `${a} 알레르기인데 찾기에 남은 공공 요리 ${left}`);
    for (const id of ids.slice(0, 3)) { await go(page, 'ext-' + id); const t = await body(page, '.albox.hit'); R.ok(t.includes(a), `ext-${id}: 직접 열었을 때 ${a} 경고가 없음`); }
    const lost = []; for (const id of FALSE[a] || []) { const n = await page.evaluate(i => EXT.find(x => x.s === i).n, id); const l = await find(page, n); if (!l.some(c => c.go === 'ext-' + id)) lost.push(id); }
    R.ok(!lost.length, `${a}: 글자만 같은데 빠진 요리 ${lost}`);
    R.ok(!realErr(errs).length, a + ' 오류 ' + realErr(errs)[0]); await ctx.close();
  }
  // 2) 재료 정보가 빈 요리(691·692·799·831): 추천하지 않고, 찾기에는 '판정 불가'로 보인다
  { const { ctx, page } = await start(['메밀'], ['두부', '밥']);
    const m = await page.evaluate(() => extMatches().filter(x => !x.x.i.length).map(x => x.x.s)); R.ok(!m.length, '재료 정보가 없는데 추천됨 ' + m);
    for (const id of [691, 692, 799, 831]) { const n = await page.evaluate(i => EXT.find(x => x.s === i).n, id), c = (await find(page, n)).find(c => c.go === 'ext-' + id); R.ok(c && /판정 불가/.test(c.t), `ext-${id}: 판정 불가 표시가 없음`); await go(page, 'ext-' + id); R.ok(/재료 목록이 없어요|판정할 수 없어요/.test(await body(page, '.albox')), `ext-${id}: 상세에 정보 부족 안내가 없음`); }
    await ctx.close(); }
  // 3) 팬케익 799 + 계란·우유·밀
  { const { ctx, page } = await start(['계란', '우유', '밀'], ['두부', '감자'], { fav: ['ext:799', 'ext:566'] });
    R.ok(!(await find(page, '팬케익')).some(c => c.go === 'ext-799'), '팬케익 799가 찾기에 보임');
    await go(page, 'ext-799'); const t = await body(page, '.albox.hit'); R.ok(['계란', '우유', '밀', '달걀', '3단계'].every(w => t.includes(w)), '799 상세에 찾은 항목이 모두 안 보임: ' + t.slice(0, 80));
    R.ok(await page.evaluate(() => [...document.querySelectorAll('ol.how li')].some(l => /달걀/.test(l.innerText) && /알레르기 재료/.test(l.innerText))), '799 순서에 알레르기 표시가 없음');
    R.ok(/\[알레르기 확인\]/.test(await page.evaluate(() => document.getElementById('shareText').value)), '799 공유 글에 알레르기 줄이 없음');
    await go(page, 'mine'); R.ok(await page.evaluate(() => [...document.querySelectorAll('[data-go="ext-799"],[data-go="ext-566"]')].filter(c => /알레르기 재료가 들어/.test(c.innerText)).length === 2), '즐겨찾기 카드에 알레르기 표시가 없음'); await ctx.close(); }
  // 4) 앱 요리: 추천에 남은 모든 요리의 순서에서 알레르기 재료가 나오면 반드시 표시된다
  const AL = await (async () => { const { ctx, page } = await open(b, { state: { ...BASE, sel: SEA } }); const k = await page.evaluate(() => Object.keys(ALLERGY)); await ctx.close(); return k; })();
  { const { ctx, page } = await start([], ['계란']);
    const bad = await page.evaluate(AL => { const out = [];
      AL.forEach(a => { state.allergy = [a]; state.alnone = false;
        RECIPES.filter(fitsAllergy).forEach(r => { const names = [...r.opt, ...r.sea].filter(n => ALLERGY[a].includes(n)); location.hash = 'recipe-' + r.id; viewRecipe(r.id);
          document.querySelectorAll('ol.how li').forEach((l, i) => { const w = names.filter(n => r.steps[i].includes(n)); if (w.length && !/알레르기/.test(l.innerText)) out.push(`${a} ${r.name} ${i + 1}단계 ${w}`); });
          const all = document.querySelector('[data-shopall]'); if (all && all.dataset.shopall.split(',').some(n => ALLERGY[a].includes(n))) out.push(`${a} ${r.name} 일괄 담기 ${all.dataset.shopall}`);
          if ([...document.querySelectorAll('.ing li.al [data-shop]')].length) out.push(`${a} ${r.name} 알레르기 줄에 담기 버튼`);
          const sh = document.getElementById('shareText').value; r.steps.forEach((s, i) => { const w = names.filter(n => s.includes(n)); if (w.length && !sh.split('\n').some(x => x.startsWith((i + 1) + '. ') && /알레르기/.test(x))) out.push(`${a} ${r.name} 공유 ${i + 1}단계`); }); }); });
      return out; }, AL);
    R.ok(!bad.length, `앱 요리 알레르기 표시 누락 ${bad.length}건: ${bad.slice(0, 6).join(' / ')}`); await ctx.close(); }
  // 5) 계란: 김치볶음밥 5단계 (상세·요리 모드·전체 단계)
  { const { ctx, page } = await start(['계란'], ['김치', '밥', '스팸']);
    const id = await page.evaluate(() => RECIPES.find(r => r.name === '김치볶음밥').id); await go(page, 'recipe-' + id);
    await page.click('.startcook'); for (let i = 0; i < 4; i++) await page.click('[data-cookmove="1"]');
    R.ok(/계란/.test(await body(page, '.cook-body')) && /알레르기 재료/.test(await body(page, '.cook-body')), '요리 모드 5단계에 알레르기 표시가 없음');
    await page.click('[data-cookpanel="steps"]'); R.ok(/알레르기 재료/.test(await body(page, '.ck-panel')), '전체 단계에 알레르기 표시가 없음');
    await page.click('[data-cookpanel="ings"]'); R.ok(await page.evaluate(() => [...document.querySelectorAll('.ck-ings li')].some(l => /계란/.test(l.innerText) && /알레르기/.test(l.innerText) && !/없음/.test(l.innerText))), '요리 모드 재료에 알레르기 표시가 없음'); await ctx.close(); }
  // 6) 빼면 안 되는 양념: 추천에서 뺀다
  { const { ctx, page } = await start(['토마토'], ['돼지고기', '두부', '또띠아', '치즈']); const l = await page.evaluate(() => rankAll().map(m => m.r.name)); R.ok(!['돼지고기파인애플볶음', '하와이안또띠아피자', '또띠아피자', '두부강정'].some(n => l.includes(n)), '케첩이 꼭 필요한 요리가 토마토 알레르기에 추천됨'); await ctx.close(); }
  { const { ctx, page } = await start(['대두'], ['배추', '애호박', '양파', '시래기']); const l = await page.evaluate(() => rankAll().map(m => m.r.name)); R.ok(!['배춧국', '강된장찌개', '시래기된장국'].some(n => l.includes(n)), '된장이 꼭 필요한 요리가 대두 알레르기에 추천됨'); await ctx.close(); }
  // 7) 라면: 뺀 재료를 권하지 않는다
  { const { ctx, page } = await start(['계란'], ['계란', '대파', '치즈', '김치'], { ramen: ['shin'] });
    for (const p of ['shin', 'sam', 'jjapa', 'buldak', 'bibim']) { await go(page, 'ramen-' + p); const t = await page.evaluate(() => [...document.querySelectorAll('#view .block')].filter(x => /넣으면 좋은|지금 재료로|추천 조합/.test((x.querySelector('h3') || {}).innerText || '')).map(x => { x.querySelectorAll('details').forEach(d => { d.open = true; }); return [...x.querySelectorAll('.rchip,small,summary,.note')].map(e => e.innerText).join(' '); }).join(' ')); R.ok(!/계란/.test(t.replace(/알레르기 재료\([^)]*\)[^.]*\.[^.]*\./g, '')), `라면 ${p}: 계란을 권함`); R.ok(/알레르기/.test(await body(page, '#view')), `라면 ${p}: 봉지 확인 안내가 없음`); }
    await go(page, 'ramen'); R.ok(!(await page.evaluate(() => [...document.querySelectorAll('.rcard .rchip')].some(c => /계란/.test(c.innerText)))), '라면 목록에서 계란을 권함');
    await page.click('[data-rtab="i"]'); R.ok(!(await page.evaluate(() => [...document.querySelectorAll('#view .block h3')].some(h => h.innerText.trim() === '계란'))), '라면 재료별에 계란이 있음'); await ctx.close(); }
  { const { ctx, page } = await start(['밀'], ['계란', '대파']); await go(page, 'ramen'); R.ok(/밀가루 면/.test(await body(page, '#view')), '밀 알레르기 라면 경고가 없음'); await go(page, 'ramen-shin'); R.ok(!/지금 가능|넣으면 좋은 재료/.test(await body(page, '#view')), '밀 알레르기인데 라면 조합을 권함'); await ctx.close(); }
  // 8) 이미 짜 둔 식단: 그대로 두되 알리고, 알레르기 재료는 담지 않는다. 직접 쓴 장보기는 건드리지 않는다
  { const plan = [['계란말이'], ['김치볶음밥'], ['잔치국수'], [], [], [], []], shop = [{ n: '계란', from: '', b: false }];
    const { ctx, page } = await start(['계란'], ['밥'], { plan, shop: [] }); await go(page, 'plan');
    const n = await page.evaluate(() => document.querySelector('[data-planshop]').dataset.planshop.split(',')); R.ok(n.includes('김치') && !n.includes('계란'), '식단 일괄 담기에 계란이 들어감: ' + n);
    R.ok(/계란말이/.test(await body(page, '.ing.plan')) && /알레르기 재료가 꼭/.test(await body(page, '#view')), '식단에 알레르기 경고가 없음');
    await page.click('[data-planshop]'); R.ok(!(await page.evaluate(() => state.shop.some(x => x.n === '계란'))), '담긴 장보기에 계란이 있음');
    await page.evaluate(sh => { state.shop = sh; save(); }, shop); await page.reload(); await settle(page); await ctx.close();
    const o = await start(['계란'], ['밥'], { shop }); await go(o.page, 'shop'); R.ok(await o.page.evaluate(() => state.shop.some(x => x.n === '계란')), '직접 쓴 장보기의 계란이 사라짐'); await o.ctx.close(); }
  // 9) 적용 범위 문구와 개수, 알레르기를 안 고른 사람은 예전과 같다
  { const { ctx, page } = await start(['계란'], ['김치', '밥']); await go(page, 'recipes'); R.ok(/꼭 들어가는 요리는 뺐어요\. 양념과 선택 재료도 확인/.test(await body(page, '.alsum')), '적용 범위 문구'); await ctx.close(); }
  { const { ctx, page } = await start([], ['김치', '밥', '두부', '계란']); const r = await page.evaluate(() => ({ own: rankAll().length, ext: extMatches().some(x => x.x.s === 834), al: document.querySelectorAll('.pill.al,.aln').length })); R.ok(r.own > 100 && r.ext && !r.al, '알레르기를 안 골랐는데 결과가 달라짐 ' + JSON.stringify(r));
    await go(page, 'ext-1027'); const t = await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.querySelector('.albox').innerText; }); R.ok(!/13가지/.test(t), '13가지 문구가 남음');
    const zero = await page.evaluate(() => { const x = EXT.find(x => x.i.length && !AL_ALL().some(a => alAllOf(x, a))); return x && x.s; function alAllOf(x, a) { return extAlItems(x, [a]).items.length || (extAlItems(x, [a]).more || extAlItems(x, [a]).dOnly || []).length; } }); if (zero) { await go(page, 'ext-' + zero); R.ok(new RegExp(AL.length + '가지 알레르기').test(await page.evaluate(() => { document.querySelectorAll('details').forEach(d => { d.open = true; }); return document.querySelector('.albox').innerText; })), '알레르기 종류 수가 실제와 다름'); } await ctx.close(); }
  await b.close(); s.close(); R.done();
})();
