// 무작위 사용: 아무 버튼이나 누르고 쓰고 뒤로 가기를 섞는다. 오류·빈 화면·깨진 저장값을 본다. 사용: SEED=1 N=350 node fuzz.js
const { serve, open, reporter, chromium, realErr, RICH, PORT } = require('./lib');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('fuzz'); let seed = +process.env.SEED || 1; const N = +process.env.N || 350;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const { page, errs } = await open(b, { w: [360, 390, 412, 800][seed % 4], h: 800, mobile: true, state: seed % 2 ? RICH : undefined });
  const words = ['김치', '두부 계란', 'ㄱㅊ', '<b>x</b>', 'constructor', '없는재료', '돼지고기 대파 우유', '    ', '밀', '"\'&'], trail = []; let done = 0, outs = 0;
  for (let i = 0; i < N; i++) {
    const r = rnd(), n = errs.length;
    if (r < 0.06 && !(await page.locator('#expAsk,#xm,#cook,#whoPop').count())) { await page.goBack(); if (!page.url().includes('localhost')) { await page.goto(`http://localhost:${PORT}/index.html`); outs++; } await page.waitForSelector('#view *'); trail.push('뒤로'); }
    const what = await page.evaluate(async ([r, q, w]) => {
      const vis = e => { const b = e.getBoundingClientRect(); return b.width && b.height && !e.disabled; };
      const root = document.getElementById('expAsk') || document.getElementById('xm') || document.getElementById('cook') || document.getElementById('whoPop') || document;
      if (r < 0.16) { const l = [...root.querySelectorAll('input[type=search],input:not([type]),textarea')].filter(vis); if (l.length) { const e = l[Math.floor(q * l.length)]; if (e.id !== 'bkText') { e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); if (e.form && q > 0.3) e.form.requestSubmit(); } return '쓰기 ' + w; } }
      const l = [...root.querySelectorAll('button,summary,input[type=checkbox]')].filter(vis).filter(e => !/file|send|copy/.test(e.dataset.bk || '') && !e.dataset.share);
      if (!l.length) return '없음'; const e = l[Math.floor(q * l.length)], nm = (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 20); e.click(); await new Promise(r => setTimeout(r, 12)); return nm;
    }, [r, rnd(), words[Math.floor(rnd() * words.length)]]).catch(e => '예외 ' + e.message.slice(0, 80));
    trail.push(what); done++;
    const c = await page.evaluate(() => { const { fresh, ...a } = state, { fresh: f2, ...b } = clean(JSON.parse(JSON.stringify(state))); const k = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k])); return { len: document.getElementById('view').textContent.trim().length, k, over: document.documentElement.scrollWidth - innerWidth, x: !!document.querySelector('#view b x') }; });
    const e = realErr(errs.slice(n));
    if (e.length || c.len < 20 || c.k.length || c.over > 1) { t.ok(false, `${i}번째 [${trail.slice(-4).join(' → ')}] 오류=${e[0] || ''} 길이=${c.len} 저장값=${c.k} 넘침=${c.over}`); if (t.fail > 8) break; } else t.ok(true);
  }
  console.log('  참고: seed', process.env.SEED || 1, '동작', done, '뒤로 가기로 앱 밖까지 나간 횟수', outs); t.done(); await b.close(); s.close();
})();
