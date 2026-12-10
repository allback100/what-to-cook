// 단위 검사: 데이터 표와 순수 함수 (브라우저 안에서 실행)
const { serve, open, reporter, chromium } = require('./lib');
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('unit');
  const { page, errs } = await open(b);
  const r = await page.evaluate(() => {
    const o = { bad: [] }; const bad = m => o.bad.push(m);
    // 재료 목록
    const dup = KNOWN.filter((k, i) => KNOWN.indexOf(k) !== i); if (dup.length) bad('KNOWN 중복: ' + dup.join(','));
    for (const g of GROUPS) if (!g[1].length) bad('빈 그룹 ' + g[0]);
    // 기본 양념은 KNOWN 안에 있어야 함
    for (const x of SEASON) if (!KSET.has(x)) bad('양념이 KNOWN에 없음: ' + x);
    // 기본 레시피: 재료·단계·나이·시간 형태
    const names = new Set();
    for (const r of RECIPES) {
      if (names.has(r.name)) bad('요리 이름 중복: ' + r.name); names.add(r.name);
      if (!r.main || !r.main.length) bad('주재료 없음: ' + r.name);
      if (!Number.isFinite(r.min) || r.min <= 0) bad('시간 이상: ' + r.name);
      if (!Array.isArray(r.age) || r.age.length < 2) bad('age 이상: ' + r.name);
      for (const n of (r.main || []).concat(r.opt || [])) if (typeof n !== 'string' || !n) bad('재료 이름 이상: ' + r.name);
    }
    // 알레르기 표: 이름이 문자열 배열인지
    for (const [a, list] of Object.entries(ALLERGY)) if (!Array.isArray(list) || !list.length) bad('ALLERGY 이상: ' + a);
    // 사진 칸: 범위 안
    const slots = Object.values(ING_PIC).filter(v => v != null);
    if (slots.some(v => !Number.isInteger(v) || v < 0 || v >= 169)) bad('ING_PIC 범위 밖 값');
    // 이름 정리·동의어
    if (canon('계란') !== '계란') bad('canon 계란');
    for (const [k, v] of Object.entries(SYN)) if (typeof v !== 'string') bad('SYN 값 이상: ' + k);
    // 검색
    const mt = (n, q) => ingMatch(n, q);
    if (!mt('계란', '계란')) bad('ingMatch 같은 이름');
    if (!mt('계란', '계')) bad('ingMatch 앞글자');
    if (mt('양파', '대파')) bad('ingMatch 다른 재료');
    // 양 늘리기
    const sc = scaleAmt('1개', 2); if (!/2/.test(sc)) bad('scaleAmt 1개x2 → ' + sc);
    // 상태 정리: 잘못된 값은 기본값으로
    const c = clean({ fs: 99, serv: 'x', spmax: -5, fav: 'no', allergy: [1, 2], theme: {} });
    if (!c || typeof c !== 'object') bad('clean 결과 없음');
    else { if (![0,1,2,3].includes(c.fs)) bad('clean fs ' + c.fs); if (![1,2,3,4].includes(c.serv)) bad('clean serv ' + c.serv); if (!Array.isArray(c.fav)) bad('clean fav'); if (!Array.isArray(c.allergy) || c.allergy.some(x => typeof x !== 'string')) bad('clean allergy'); }
    o.n = { known: KNOWN.length, recipes: RECIPES.length, allergy: Object.keys(ALLERGY).length };
    return o;
  });
  t.ok(r.bad.length === 0, r.bad.join(' | ') || 'ok');
  r.bad.forEach(x => t.ok(false, x));
  // 외부 레시피 파일
  const ext = JSON.parse(require('fs').readFileSync(require('path').resolve(__dirname, '..', 'recipes.json'), 'utf8'));
  const list = Array.isArray(ext) ? ext : (ext.r || ext.recipes || Object.values(ext));
  t.ok(list.length > 1000, 'recipes.json 개수 ' + list.length);
  t.ok(list.every(x => x && (x.n || x.name)), 'recipes.json 이름 없는 항목');
  const hash = require('crypto').createHash('md5').update(require('fs').readFileSync(require('path').resolve(__dirname, '..', 'recipes.json'))).digest('hex');
  console.log('  참고: 재료 %d, 기본 요리 %d, 외부 요리 %d', r.n.known, r.n.recipes, list.length);
  const ver = (await page.content()).match(/EXT_VER = "([0-9a-f]+)"/); t.ok(ver && ver[1] === hash.slice(0, 8), 'EXT_VER(' + (ver && ver[1]) + ')이 recipes.json 해시 앞 8자리(' + hash.slice(0, 8) + ')와 다름');
  const real = errs.filter(e => !/ERR_TUNNEL|ERR_CONNECTION|Failed to load resource/.test(e)); t.ok(real.length === 0, '콘솔 오류 ' + real.join(' | '));
  t.done(); await b.close(); s.close();
})();
