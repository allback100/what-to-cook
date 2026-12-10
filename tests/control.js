// 음성 대조: 일부러 넘치게 만들면 layout 검사가 실패해야 한다
const { serve, open, reporter, chromium } = require('./lib'); const { check } = require('./layout');
(async () => {
  const s = await serve(); const b = await chromium.launch(); const t = reporter('control(실패해야 정상)');
  const { page } = await open(b, { w: 360, mobile: true });
  await page.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'width:600px;height:20px;background:red'; document.getElementById('view').appendChild(d); });
  const probe = { ok: (c, m) => { console.log(c ? '  놓침: 넘침을 못 잡음' : '  잡음: ' + m.slice(0, 80)); process.exitCode = c ? 1 : 0; } };
  await check(page, '일부러 넘침', probe);
  await b.close(); s.close();
})();
