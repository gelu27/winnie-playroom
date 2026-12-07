// 塗鴉與上色專項測試：iPad 觸控畫線、換色、橡皮擦、上一步、清除，以及上色模式點滿所有區塊。
const { chromium, devices } = require('playwright');
const OUT = __dirname + '/out'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPad Pro 11 landscape'] }), page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://localhost:8765/');
  await page.evaluate(() => { localStorage.setItem('wt_settings', JSON.stringify({ rec: 'C', enRec: 'K', play: 20, rest: 20, music: 'off', v3: true, tiles: ['draw'] })); localStorage.setItem('wt_session', JSON.stringify({ end: Date.now() + 3 * 3600e3, warned: true, restEnd: null })); });
  await page.reload(); await page.waitForTimeout(1200);
  await page.locator('#startBtn').click(); await page.waitForTimeout(500);
  { const t = await page.locator('#menuTiles .tile', { hasText: '塗鴉' }).boundingBox(); await page.touchscreen.tap(t.x + t.width / 2, t.y + t.height / 2); await page.waitForTimeout(700); await page.touchscreen.tap(t.x + t.width / 2, t.y + t.height / 2); } await page.waitForTimeout(800);
  const cv = page.locator('canvas.drwcv'), bb = await cv.boundingBox();
  const px = () => cv.evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const stroke = async (x0, y0, x1, y1) => { await page.mouse.move(x0, y0); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(x0 + (x1 - x0) * i / 12, y0 + (y1 - y0) * i / 12); await page.mouse.up(); };
  const a = await px();
  await stroke(bb.x + 100, bb.y + 100, bb.x + 500, bb.y + 250);
  const b1 = await px();
  await page.locator('.dsw').nth(0).click(); await stroke(bb.x + 100, bb.y + 300, bb.x + 600, bb.y + 280);
  await page.locator('.dsz').nth(2).click(); await page.locator('.dsw').nth(3).click(); await stroke(bb.x + 200, bb.y + 400, bb.x + 700, bb.y + 150);
  const b2 = await px(); await page.screenshot({ path: OUT + '/draw-free.png' });
  await page.locator('#dErase').click(); await stroke(bb.x + 100, bb.y + 100, bb.x + 500, bb.y + 250); const b3 = await px();
  await page.locator('#dUndo').click(); const b4 = await px();
  await page.locator('#dClear').click(); await page.locator('#dClear').click(); const b5 = await px();
  console.log('像素', { a, 畫一筆: b1, 三筆: b2, 橡皮擦後: b3, 上一步後: b4, 清除後: b5 });
  const ok = [a === 0, b1 > 0, b2 > b1, b3 < b2, b4 > b3, b5 === 0];
  // 上色模式
  await page.locator('.seg button').nth(1).click(); await page.waitForTimeout(500);
  for (let k = 0; k < 9; k++) {
    const n = await page.locator('.rg').count();
    for (let i = 0; i < n; i++) { await page.locator('.dsw').nth((i + k) % 9).click(); await page.locator('.rg').nth(i).dispatchEvent('click'); if (k === 0 && i === 2) await page.screenshot({ path: OUT + '/draw-fill.png' }); }
    await page.waitForTimeout(2600);
    const done = await page.locator('#again2').count();
    if (!done) { ok.push(false); console.log('第', k, '張沒有結束'); break; }
    await page.locator('#again2').click(); await page.waitForTimeout(500);
  }
  console.log('檢查', ok.every(Boolean) ? '通過' : '失敗 ' + ok, errs.length ? errs : '無 JS 錯誤');
  await b.close(); process.exit(ok.every(Boolean) && !errs.length ? 0 : 1);
})();
