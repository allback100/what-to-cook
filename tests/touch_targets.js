// 누르는 곳 크기: 보이는 크기(짧은 쪽)가 32px보다 작으면 실패. 손가락이 실제로 닿는 범위는 버튼 가운데에서 위아래·좌우로 옮겨 가며 재서 40px을 목표로 한다 (글 속 링크 제외)
// 320px 폭은 전체가 0.9배라 32px 기준은 28.8px. 개수는 배율을 빼지 않은 화면 픽셀 그대로 센다
const { serve, open, reporter, chromium, go, RICH } = require('./lib'); const { SCREENS } = require('./layout');
(async () => {
  const s = await serve(), b = await chromium.launch(), t = reporter('touch_targets'); let all = 0, seen = 0, hit = 0, folded = 0; const left = {};
  await Promise.all([320, 390, 412].map(async w => { const { page } = await open(b, { w, h: 800, mobile: true, state: RICH });
    for (const h of SCREENS) { await go(page, h);
      const r = await page.evaluate(() => { const bad = [], low = []; let n = 0, small = 0, fold = 0; document.documentElement.style.scrollBehavior = 'auto';
        for (const e of document.querySelectorAll('button, summary, #view a, #view input:not([type=checkbox]):not([type=file]), #view label.chk')) {
          const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue; if (e.tagName === 'A' && e.closest('.note, .custnote, .empty, .cred, h3, .fblink')) continue; if (e.closest('.star')) continue;
          n++; const m = Math.min(b.width, b.height), name = `${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 12)}(${Math.round(b.width)}×${Math.round(b.height)})`;
          if (m < 28.5) bad.push(name); if (m >= 40) continue; small++;
          const d = e.closest('details:not([open])'); if (d && e.tagName !== 'SUMMARY') { d.open = true; fold++; }
          e.scrollIntoView({ block: 'center', inline: 'center' }); const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, on = (a, c) => { const z = document.elementFromPoint(a, c); return !!z && (z === e || e.contains(z)); };
          const run = (dx, dy) => { let k = 0; while (k < 30 && on(x + dx * (k + 1), y + dy * (k + 1))) k++; return k; }, W = run(-1, 0) + run(1, 0) + 1, H = run(0, -1) + run(0, 1) + 1;
          if (!on(x, y)) bad.push('가려짐 ' + name); else if (Math.min(W, H) < 32) bad.push(`닿는 범위 ${W}×${H} ` + name); else if (Math.min(W, H) < 40) low.push(`${name}→${W}×${H}`); }
        return { bad, low, n, small, fold }; });
      all += r.n; seen += r.small; hit += r.low.length; folded += r.fold; r.low.forEach(x => { left[`${w}px ${h} ${x}`] = 1; }); t.ok(!r.bad.length, `${w}px ${h}: ${[...new Set(r.bad)].slice(0, 5).join(', ')}`); } }));
  t.ok(hit <= all * 0.02, `닿는 범위가 40px보다 작은 곳이 ${hit}곳으로 많아짐: ${Object.keys(left).slice(0, 8).join(' / ')}`);
  console.log(`  참고: 잰 곳 ${all}곳. 보이는 크기가 40px보다 작은 곳 ${seen}곳, 그중 실제로 닿는 범위도 40px보다 작은 곳 ${hit}곳${hit ? ' (' + Object.keys(left).slice(0, 4).join(' / ') + ')' : ''}`); t.done(); await b.close(); s.close();
})();
