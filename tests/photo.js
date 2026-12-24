// 요리 사진: 주소가 맞게 만들어지는지, 한 장을 한 번에 알맞은 크기로 받는지, 안 열리면 예전 주소 → 그림 순서로 바뀌는지 (바깥 사이트는 흉내만 낸다)
const { serve, reporter, chromium, go, settle, RICH, PORT } = require('./lib'); const crypto = require('crypto');
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('photo');
  const start = async (rule, hash = '#home', dpr = 3) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true }), hits = [];
    await ctx.route(/^https?:\/\/(?!localhost)/, r => { const u = r.request().url(); if (r.request().resourceType() !== 'image') return r.abort(); hits.push(u); return rule(u) ? r.fulfill({ contentType: 'image/png', body: DOT }) : r.abort(); });
    const page = await ctx.newPage(); await page.addInitScript(x => { if (location.hostname === 'localhost') localStorage.setItem('naengteol-v1', x); }, JSON.stringify(RICH));
    await page.goto(`http://localhost:${PORT}/index.html${hash}`); await page.waitForSelector('#view *'); return { ctx, page, hits };
  };
  const show = async (page, h) => { await go(page, h); for (let i = 0; i < 3; i++) { await page.waitForTimeout(120); await settle(page); } };
  const DIRECT = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\//, OLD = /^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\//;
  // 1) 주소 만들기: 133가지 모두
  let a = await start(() => true);
  const all = await a.page.evaluate(() => RECIPES.map(r => { const d = document.createElement('template'); d.innerHTML = art(r.art, r.name); const i = d.content.querySelector('img'); return { id: r.id, n: r.name, p: PHOTO[r.name], src: i && i.getAttribute('src'), set: i && i.getAttribute('srcset'), sizes: i && i.getAttribute('sizes'), old: i && i.dataset.old }; }));
  t.ok(all.length === 133 && all.every(x => x.src), '요리 133가지 모두 사진 주소가 있음');
  const wk = all.filter(x => x.p.length === 6), bad = [];
  for (const x of wk) {
    const f = x.p[0].replace(/ /g, '_'), h = crypto.createHash('md5').update(f).digest('hex'), set = x.set.split(', ').map(y => y.split(' ')), dir = `/commons/thumb/${h[0]}/${h.slice(0, 2)}/`, raw = `/commons/${h[0]}/${h.slice(0, 2)}/${f}`;
    for (const [u, w] of set) { const p = decodeURIComponent(new URL(u).pathname), n = +w.slice(0, -1); if (p.includes('/thumb/') ? !(p.includes(dir + f + '/') && [250, 500, 960].includes(n) && n < x.p[5] && p.includes(`/${n}px-`)) : !(p.endsWith(raw) && n === x.p[5] && n <= 960)) bad.push(x.n + ' ' + u); }
    if (!set.length || set[set.length - 1][0] !== x.src || !/33vw$/.test(x.sizes) || !OLD.test(x.old) || decodeURIComponent(new URL(x.old).pathname.split('FilePath/')[1]) !== x.p[0]) bad.push(x.n + ' 속성');
  }
  t.ok(wk.length === 105 && !bad.length, `위키미디어 주소가 규칙과 다름: ${bad.slice(0, 3).join(' | ')}`);
  t.ok(all.filter(x => x.p.length !== 6).every(x => x.p[3] && x.src === x.p[3].u && !x.set && !x.old), '다른 곳의 사진 28장은 예전 그대로');
  // 2) 다 열릴 때: 한 장에 한 번, 화면에 맞는 크기
  const w = u => +((u.match(/\/(\d+)px-/) || [])[1] || 0);
  t.ok(all.length && !a.hits.some(u => OLD.test(u)), '새 주소가 열리면 예전 주소는 부르지 않음'); await a.ctx.close();
  const bigId = all.find(x => x.p.length === 6 && x.p[5] > 960).id;
  // 화면 배율(갤럭시 2.6~3.5)마다 새로 켜서, 처음 받는 크기를 본다 (이미 받은 큰 사진이 있으면 브라우저가 그걸 다시 쓰므로 화면을 섞지 않는다)
  for (const dpr of [2, 2.625, 3, 3.5]) for (const [h, want, what] of [['#search', 500, '목록 카드'], ['#course', 250, '목록 줄의 작은 그림'], ['상세', 960, '요리 상세의 큰 사진']]) {
    const at = h === '상세' ? '#recipe-' + bigId : h, c = await start(() => true, at, dpr); await show(c.page, at);
    const got = c.hits.filter(u => DIRECT.test(u)), px = got.map(w).filter(Boolean);
    t.ok(px.length && new Set(got).size === got.length && (want === 960 ? px.includes(960) : px.every(x => x === want)), `${what}(배율 ${dpr}): ${want}짜리를 한 번만 받음 → ${px}`); await c.ctx.close();
  }
  a = await start(() => true);
  await a.page.evaluate(() => document.documentElement.setAttribute('data-nw', '2')); await show(a.page, '#recipes');
  const wide = await a.page.evaluate(() => { document.documentElement.setAttribute('data-nw', '2'); route(); return [...document.querySelectorAll('#view .card img[srcset]')].map(i => i.sizes); });
  t.ok(wide.length && wide.every(x => /100vw$/.test(x)), '글자가 커서 카드가 한 줄에 하나면 큰 사진');
  await a.ctx.close();
  // 3) 새 주소가 막힐 때: 예전 주소로 한 번 더 받아서 사진이 남음
  a = await start(u => !DIRECT.test(u)); await show(a.page, '#search'); await a.page.waitForTimeout(300);
  let st = await a.page.evaluate(() => { const v = [...document.querySelectorAll('#view .pic')].filter(p => p.getBoundingClientRect().top < innerHeight); return { n: v.length, pic: v.filter(p => p.querySelector('img') && !p.classList.contains('nophoto')).length }; });
  const old = a.hits.filter(u => OLD.test(u)); t.ok(st.n > 2 && st.pic === st.n && old.length > 2 && new Set(old).size === old.length, `새 주소가 막혀도 예전 주소로 사진이 나옴 (${st.pic}/${st.n}, 예전 주소 ${old.length}번)`); await a.ctx.close();
  // 4) 모두 막힐 때: 그림으로 바뀌고 깨진 사진이 남지 않음
  a = await start(() => false); await show(a.page, '#search'); await a.page.waitForTimeout(400);
  st = await a.page.evaluate(() => { const v = [...document.querySelectorAll('#view .pic')].filter(p => p.getBoundingClientRect().top < innerHeight); return { n: v.length, draw: v.filter(p => p.classList.contains('nophoto') && !p.querySelector('img') && p.querySelector('svg.art')).length }; });
  t.ok(st.n > 2 && st.draw === st.n, `다 막히면 그림으로 바뀜 (${st.draw}/${st.n})`); await a.ctx.close();
  t.done(); await b.close(); s.close();
})();
