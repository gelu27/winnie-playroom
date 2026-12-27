// 塗鴉與上色專項測試（iPad 觸控）：自由畫畫（筆刷、對稱、橡皮擦、上一步、清除、轉向保留）、
// 幫它上色（全部 12 張）、照樣上色（1～5 級，故意先點錯色）、描一描（1～5 級，沿導引線描）。
// 用法：python3 -m http.server 8765 &  然後  node tools/autotest/draw.js
const { chromium, devices } = require('playwright');
const OUT = __dirname + '/out'; require('fs').mkdirSync(OUT, { recursive: true });
const fails = []; const check = (ok, msg) => { if (!ok) { fails.push(msg); console.log('✗', msg); } else console.log('✓', msg); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPad Pro 11 landscape'] }), page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const boot = async (lv) => {
    await page.goto('http://localhost:8765/');
    await page.evaluate((lv) => { localStorage.setItem('wt_settings', JSON.stringify({ rec: 'C', enRec: 'K', play: 20, rest: 20, music: 'off', v3: true, tiles: ['draw'], lvFix: lv ? { draw: lv } : {} })); localStorage.setItem('wt_session', JSON.stringify({ end: Date.now() + 3 * 3600e3, warned: true, restEnd: null })); }, lv);
    await page.reload(); await page.waitForTimeout(1000);
    await page.locator('#startBtn').click(); await page.waitForTimeout(400);
    const t = await page.locator('#menuTiles .tile', { hasText: '塗鴉' }).boundingBox();
    await page.touchscreen.tap(t.x + t.width / 2, t.y + t.height / 2); await page.waitForTimeout(700);
    await page.touchscreen.tap(t.x + t.width / 2, t.y + t.height / 2); await page.waitForTimeout(700);
  };
  const mode = async (i) => { await page.locator('.seg button').nth(i).click(); await page.waitForTimeout(500); };
  const ink = (sel) => page.locator(sel).evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  const stroke = async (pts) => { await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down(); for (const p of pts.slice(1)) await page.mouse.move(p[0], p[1]); await page.mouse.up(); };
  const seg = (x0, y0, x1, y1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);

  // ---- 自由畫畫 ----
  await boot(); await mode(0);
  let bb = await page.locator('canvas.drwcv').boundingBox();
  check(await ink('canvas.drwcv') === 0, '自由畫：一開始是空白');
  await stroke(seg(bb.x + 100, bb.y + 100, bb.x + 500, bb.y + 250)); const a1 = await ink('canvas.drwcv'); check(a1 > 0, '自由畫：畫一筆有墨');
  await page.locator('.dbr[data-b=crayon]').click(); await page.locator('.dsw').nth(0).click(); await page.locator('.dbr[data-b=crayon]').click();
  await stroke(seg(bb.x + 100, bb.y + 300, bb.x + 600, bb.y + 280)); const a2 = await ink('canvas.drwcv'); check(a2 > a1, '自由畫：蠟筆');
  await page.locator('.dbr[data-b=rainbow]').click(); await stroke(seg(bb.x + 200, bb.y + 400, bb.x + 900, bb.y + 200, 40)); const a3 = await ink('canvas.drwcv'); check(a3 > a2, '自由畫：彩虹筆');
  await page.locator('#dMirror').click(); await page.locator('.dbr[data-b=marker]').click(); await page.locator('.dsz').nth(2).click();
  await stroke(seg(bb.x + 60, bb.y + 450, bb.x + 300, bb.y + 600)); const a4 = await ink('canvas.drwcv'); check(a4 > a3 + 5000, '自由畫：對稱（一筆畫出兩邊）');
  await page.screenshot({ path: OUT + '/draw-free.png' });
  await page.locator('#dErase').click(); await stroke(seg(bb.x + 100, bb.y + 100, bb.x + 500, bb.y + 250)); const a5 = await ink('canvas.drwcv'); check(a5 < a4, '自由畫：橡皮擦');
  await page.locator('#dUndo').click(); check(await ink('canvas.drwcv') === a4, '自由畫：上一步');
  await page.setViewportSize({ width: 1000, height: 700 }); await page.waitForTimeout(500);
  check(await ink('canvas.drwcv') > 0, '自由畫：畫面大小改變後圖還在');
  await page.setViewportSize({ width: 1194, height: 834 }); await page.waitForTimeout(400);
  await page.locator('#dClear').click(); await page.locator('#dClear').click(); check(await ink('canvas.drwcv') === 0, '自由畫：清除（點兩下）');

  // ---- 幫它上色：12 張全部塗完 ----
  await mode(1);
  for (let k = 0; k < 12; k++) {
    const n = await page.locator('.cfill .rg').count();
    for (let i = 0; i < n; i++) { await page.locator('.dsw').nth((i + k) % 9).click(); await page.locator('.cfill .rg').nth(i).dispatchEvent('click'); if (k === 0 && i === 2) await page.screenshot({ path: OUT + '/draw-fill.png' }); }
    await page.waitForTimeout(2300);
    if (!await page.locator('#again2').count()) { check(false, `上色第 ${k + 1} 張塗完後沒有結束`); break; }
    if (k === 11) check(true, '上色：12 張都能塗完並結束');
    else await page.locator('#again2').click(), await page.waitForTimeout(400);
  }

  // ---- 照樣上色（各級）、描一描（各級） ----
  for (const L of [1, 3, 4, 5]) {
    await boot(L); await mode(2);
    const n = await page.locator('.cm .rg').count();
    // 先故意點一個錯顏色
    const t0 = +await page.locator('.cm .rg').first().getAttribute('data-t');
    await page.locator('.dsw').nth((t0 + 1) % 9).click(); await page.locator('.cm .rg').first().dispatchEvent('click');
    check(await page.locator('.cm .rg').first().getAttribute('fill') === '#FBF6EA', `照樣上色 ${L} 級：點錯顏色不會塗上去`);
    for (let i = 0; i < n; i++) { const t = +await page.locator('.cm .rg').nth(i).getAttribute('data-t'); await page.locator('.dsw').nth(t).click(); await page.locator('.cm .rg').nth(i).dispatchEvent('click'); if (L === 1 && i === 1) await page.screenshot({ path: OUT + '/draw-copy.png' }); }
    await page.waitForTimeout(2300); check(await page.locator('#again2').count() > 0, `照樣上色 ${L} 級：塗對全部會結束`);

    await boot(L); await mode(3);
    for (let r = 0; r < 4; r++) {
      const d = await page.locator('.trg path.tg').getAttribute('d'); if (!d) break;
      const pts = d.replace(/[MZ]/g, '').split('L').map(s => s.trim().split(' ').map(Number));
      const wr = await page.locator('.trwrap').boundingBox();
      const sp = pts.map(([x, y]) => [wr.x + x / 100 * wr.width, wr.y + y / 100 * wr.height]);
      if (L === 3 && r === 0) { // 故意亂畫一筆（應該被擦掉）
        await stroke([...seg(wr.x + 20, wr.y + 20, wr.x + wr.width - 20, wr.y + 40, 40), ...seg(wr.x + wr.width - 20, wr.y + 40, wr.x + 20, wr.y + wr.height - 40, 40), ...seg(wr.x + 20, wr.y + wr.height - 40, wr.x + wr.width - 20, wr.y + wr.height - 20, 40)]); await page.waitForTimeout(1800);
        check(await ink('canvas.drwcv') === 0, '描一描：亂畫會被擦掉重來');
      }
      await stroke(sp.filter((_, i) => i % 2 === 0).concat([sp[sp.length - 1]]));
      if (r === 0) await page.screenshot({ path: OUT + `/draw-trace-${L}.png` });
      await page.waitForTimeout(2300);
      if (await page.locator('#again2').count()) break;
    }
    check(await page.locator('#again2').count() > 0, `描一描 ${L} 級：照線描完會結束`);
  }
  check(!errs.length, 'JS 沒有錯誤' + (errs.length ? '：' + errs[0] : ''));
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
