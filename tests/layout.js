// 레이아웃 검사: 가로로 넘침, 화면 밖으로 나간 요소, 겹침 (여러 화면 × 3가지 폭)
const { serve, open, reporter, chromium, go, RICH } = require('./lib');
const SCREENS = ['#home', '#ingredients', '#expiry', '#recipes', '#search', '#course', '#ramen', '#shop', '#mine', '#plan', '#meal', '#settings', '#recipe-1', '#ramen-shin'];
async function check(page, label, t) {
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, out = [];
    const sw = document.documentElement.scrollWidth; if (sw > W + 1) out.push(`가로 스크롤 ${sw}>${W}`);
    for (const el of document.querySelectorAll('#view *, header *')) {
      const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const cs = getComputedStyle(el); if (cs.position === 'fixed' || el.closest('[hidden]')) continue;
      let p = el.parentElement, clipped = false; while (p && p !== document.body) { const o = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(o.overflowX)) { clipped = true; break; } p = p.parentElement; }
      if (!clipped && (b.right > W + 2 || b.left < -2)) { out.push(`밖으로 나감 <${el.tagName.toLowerCase()} ${(el.className + '').slice(0, 20)}> ${Math.round(b.left)}~${Math.round(b.right)} (폭 ${W})`); if (out.length > 4) break; }
    }
    for (const i of document.querySelectorAll('#view input[placeholder]')) { if (!i.clientWidth || i.value) continue; const c = getComputedStyle(i), x = window.__cv || (window.__cv = document.createElement('canvas').getContext('2d')); x.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; if (x.measureText(i.placeholder).width > i.offsetWidth - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth) - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1) out.push(`입력칸 안내가 잘림 '${i.placeholder}'`); }
    // 버튼 글자가 버튼 밖으로 삐져나오는지 (일부러 말줄임한 것 제외)
    for (const b of document.querySelectorAll('#view button, #topnav button, #barIn button, .top button')) {
      const r = b.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) { if (!n.data.trim()) continue; let e = n.parentElement, ell = false; while (e && e !== b.parentElement) { const c = getComputedStyle(e); if (c.textOverflow === 'ellipsis' || c.position === 'absolute' || /st\b|spice|wheel/.test(e.className + '')) ell = true; e = e.parentElement; }
        if (ell) continue; const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (q.width && (q.right > r.right + 2 || q.left < r.left - 2 || q.bottom > r.bottom + 3)) { out.push(`버튼 글자 넘침 '${n.data.trim().slice(0, 14)}'`); break; } }
      if (out.length > 6) break;
    }
    // 글자가 상자에 잘리는지: 넘치면 숨기는(…표시 없는) 상자 밖으로 글자가 나가면 실패
    { const w = document.createTreeWalker(document.getElementById('view'), NodeFilter.SHOW_TEXT); let n, k = 0;
      while ((n = w.nextNode()) && k < 4) { const tx = n.data.trim(), p = n.parentElement; if (!tx || !p.getClientRects().length || p.closest('svg,.vh,.st,.spice,.art,.spin,textarea,[aria-hidden=true]')) continue;
        const g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (!q.width) continue;
        if (tx.length <= 8 && !/[\s·]/.test(tx)) { const ys = new Set([...g.getClientRects()].map(r => Math.round(r.top / 4))); if (ys.size > 1) { out.push(`낱말이 쪼개짐 '${tx}'`); k++; continue; } }
        if (p.closest('.sv') && p.closest('.sv').scrollWidth > p.closest('.sv').clientWidth + 1) { out.push(`설정 값이 잘림 '${tx.slice(0, 14)}'`); k++; continue; }
        for (let e = p; e && e.id !== 'view'; e = e.parentElement) { const c = getComputedStyle(e); if (c.textOverflow === 'ellipsis' || /(auto|scroll)/.test(c.overflowX)) break; if (c.overflowX === 'hidden') { const r = e.getBoundingClientRect(); if (q.right > r.right + 2 || q.left < r.left - 2 || (c.overflowY === 'hidden' && q.bottom > r.bottom + 3)) { out.push(`글자 잘림 '${tx.slice(0, 14)}'`); k++; } break; } } } }
    // 맨 아래까지 내렸을 때 마지막 내용이 아래 메뉴에 가리지 않는지
    const y = window.scrollY; window.scrollTo(0, 1e7);
    const last = [...document.querySelectorAll('#view > *')].filter(e => e.getBoundingClientRect().height && getComputedStyle(e).position !== 'fixed' && getComputedStyle(e).position !== 'absolute').pop();
    const tops = ['#topnav', '#bar'].map(s => document.querySelector(s)).filter(e => e && e.getBoundingClientRect().height).map(e => e.getBoundingClientRect().top);
    if (last && tops.length && last.getBoundingClientRect().bottom > Math.min(...tops) + 1) out.push(`마지막 내용이 아래 메뉴에 가림 ${Math.round(last.getBoundingClientRect().bottom)}>${Math.round(Math.min(...tops))}`);
    window.scrollTo(0, y);
    return out;
  });
  t.ok(r.length === 0, `${label}: ${r.join(' ; ')}`);
}
module.exports = { check, SCREENS };
if (require.main === module) (async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('layout');
  for (const [st, state] of [['처음', undefined], ['사용중', RICH], ['빈 냉장고', { whoSet: true, sel: [], custom: [] }]]) for (const w of [320, 390, 768]) { const { page } = await open(b, { w, h: 800, mobile: w < 700, state });
    for (const h of SCREENS) { await go(page, h); await check(page, `${st} ${w}px ${h}`, t); } }
  t.done(); await b.close(); s.close();
})();
