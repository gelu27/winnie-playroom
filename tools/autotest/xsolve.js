// 聖誕節小遊戲：照規則「會玩」的自動試玩（每款每個模式、每個難度都玩到完成），
// 記錄錯誤、卡住、每局花多久、說了哪些句子（沒錄音的會列出來）。
// 用法：python3 -m http.server 8765 之後，REPS=2 DEV=ipad node tools/autotest/xsolve.js
const { chromium, devices } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
const REPS0 = +(process.env.REPS || 0), DEV = process.env.DEV || 'ipad';
const OUT = process.env.OUT || __dirname + '/out';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const LVS = process.env.LVS ? process.env.LVS.split(',').map(Number) : [1, 2, 3, 4];
fs.mkdirSync(OUT, { recursive: true });
const XM0 = { xtree: ['color', 'count', 'free'], xgift: ['num', 'shape', 'ord'], xdeer: ['size', 'tall'], xcookie: ['bake', 'order'], xsock: ['q'], xsnow: ['flake', 'mirror'], xbell: ['song', 'beat', 'pitch'], xword: ['learn', 'zh', 'en'] };
const XM = process.env.MODES ? Object.fromEntries(Object.entries(XM0).map(([g, ms]) => [g, ms.filter(m => process.env.MODES.split(',').includes(m))]).filter(([, ms]) => ms.length)) : XM0;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...(DEV === 'ipad' ? devices['iPad Pro 11 landscape'] : devices['Pixel 7 landscape']), deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
  const W = (ms) => page.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })) });
  const tapAt = async (x, y) => { await touch('touchStart', [[x, y]]); await W(50); await touch('touchEnd', []); };
  const box = async (sel) => page.locator(sel).first().boundingBox();
  const tap = async (sel) => { await W(500); const b = await box(sel); if (!b) throw new Error('沒有 ' + sel); await tapAt(b.x + b.width / 2, b.y + b.height / 2); };
  const dragTo = async (a, b, n = 12) => { await touch('touchStart', [a]); for (let k = 1; k <= n; k++) { await touch('touchMove', [[a[0] + (b[0] - a[0]) * k / n + (Math.random() - .5) * 6, a[1] + (b[1] - a[1]) * k / n + (Math.random() - .5) * 6]]); await W(16); } await touch('touchEnd', []); await W(350); };
  const ctr = (b) => [b.x + b.width / 2, b.y + b.height / 2];
  const dragEl = async (h1, h2) => { const a = await h1.boundingBox(), b = await h2.boundingBox(); await dragTo(ctr(a), ctr(b)); await W(450); };
  const done = () => page.evaluate(() => !!document.querySelector('#again2'));
  const waitDone = async (ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await done()) return true; await W(250); } return false; };
  const said = () => page.evaluate(() => window.__saidList.slice());
  const lastSaid = async (re) => { const s = await said(); for (let i = s.length - 1; i >= 0; i--) if (re.test(s[i].join(''))) return s[i]; return null; };
  await page.addInitScript(() => { window.__saidList = []; window.__saidSet = {}; window.__sayHook = (p, en) => { window.__saidList.push(p); for (const x of p) window.__saidSet[x] = 1; if (en) window.__saidSet['EN:' + en] = 1; }; });

  // 每種模式怎麼玩
  const S = {
    xtree: {
      color: async () => { for (let k = 0; k < 12; k++) {
        const it = page.locator('#tray2 .item.orn').first(); if (!(await it.count())) break;
        const c = await it.evaluate(e => e.querySelector('circle').getAttribute('fill'));
        const spot = page.locator('.xspot.ring:not(.done)').filter({ has: page.locator('xpath=self::*') });
        const idx = await page.evaluate((c) => [...document.querySelectorAll('.xspot.ring:not(.done)')].findIndex(s => s.style.getPropertyValue('--c') === c), c);
        await dragEl(it, page.locator('.xspot.ring:not(.done)').nth(idx)); } },
      count: async () => {
        const need = await page.$$eval('.xtneed', ns => ns.map(n => [n.querySelector('circle').getAttribute('fill'), +n.querySelector('b').textContent]));
        for (const [c, n] of need) for (let k = 0; k < n; k++) {
          const i = await page.evaluate((c) => [...document.querySelectorAll('.xtpool .item')].findIndex(e => e.querySelector('circle').getAttribute('fill') === c), c);
          await dragEl(page.locator('.xtpool .item').nth(i), page.locator('.xspot:not(.done)').first()); }
        if (Math.random() < .3) { await tap('.xok'); await W(600); } // 有時太早按（應該已經對了）
        await W(400); if (!(await done()) && await page.locator('.xok').count()) await tap('.xok'); },
      free: async () => { for (let k = 0; k < 4; k++) await dragEl(page.locator('.xtpool .item').nth(k), page.locator('.xtree')); await tap('.xok'); },
    },
    xgift: {
      num: async () => { const LI = ['零', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
        for (let k = 0; k < 6; k++) { const it = page.locator('#tray2 .item.giftit').first(); if (!(await it.count())) break; const n = LI.indexOf((await it.getAttribute('aria-label')).replace('個點點', '')); await dragEl(it, page.locator(`.xhouse[data-k="${n}"]`)); } },
      shape: async () => { for (let k = 0; k < 6; k++) { const it = page.locator('#tray2 .item.giftit').first(); if (!(await it.count())) break; await dragEl(it, page.locator(`.xhouse[data-k="${await it.getAttribute('aria-label')}"]`)); } },
      ord: async () => { for (let q = 0; q < 3; q++) { await W(500); const t = +(await page.textContent('.xordn')); await tap(`#tray2 .qopt >> nth=${t - 1}`); await W(3000); } },
    },
    xdeer: Object.fromEntries(['size', 'tall'].map(m => [m, async () => {
      const ins = (await lastSaid(/放在第一個/)).join(''); const rev = /最大|最高/.test(ins);
      const ks = (await page.$$eval('#tray2 .xdeer', es => es.map(e => +e.dataset.k))).sort((a, b) => rev ? b - a : a - b);
      for (let i = 0; i < ks.length; i++) await dragEl(page.locator(`#tray2 .xdeer[data-k="${ks[i]}"]`), page.locator('.xdslot').nth(i)); }])),
    xcookie: {
      bake: async () => {
        for (let k = 0; k < 5; k++) { await tap('.xdough'); await W(150); } await W(2300);
        const r = await box('.xrollbox'), p = await box('.xpin'); let x = ctr(p);
        await touch('touchStart', [x]); for (let k = 0; k < 90 && await page.locator('.xpin').count(); k++) { x = [r.x + r.width / 2 + Math.sin(k / 6) * r.width * .3, x[1]]; await touch('touchMove', [x]); await W(16); } await touch('touchEnd', []);
        await W(2200);
        const N = +(await page.textContent('.xkneed b')); const sb = await box('.xsheet');
        const extra = Math.random() < .3 ? 1 : 0; // 有時多壓一個再拿掉
        for (let k = 0; k < N + extra; k++) { await tapAt(sb.x + sb.width * (.12 + (k % 5) * .18), sb.y + sb.height * (.25 + Math.floor(k / 5) * .4)); await W(250); }
        if (extra) { await tap('.xsheet .xg'); await W(300); }
        await tap('.xok'); await W(2800);
        await dragEl(page.locator('.xpan'), page.locator('.xoven')); await W(8600);
        const n = await page.locator('.xgc').count(); for (let k = 0; k < n; k++) { await tap(`.xgc >> nth=${k}`); await W(200); } await W(2600);
        await tap(`#tray2 .qopt[data-v="${N}"]`); },
      order: async () => { const ks = (await page.$$eval('#tray2 .xkcard', es => es.map(e => +e.dataset.k))).sort((a, b) => a - b);
        for (let i = 0; i < ks.length; i++) await dragEl(page.locator(`#tray2 .xkcard[data-k="${ks[i]}"]`), page.locator('.xkslot').nth(i)); },
    },
    xsock: { q: async () => { for (let q = 0; q < 3; q++) {
      await W(600); const qs = (await lastSaid(/哪些是/)).join(''), need = await page.evaluate((qs) => { const X = window.__XM; const qq = [...X.SOCK_Q, ...X.SOCK_Q2].find(([n]) => qs.includes(`哪些是${n}？`)); return qq[1]; }, qs);
      const pics = await page.$$eval('.xsk .xin', es => es.map(e => e.textContent));
      const okIdx = await page.evaluate(([pics, need]) => pics.map((p, i) => [p, i]).filter(([p]) => { const it = window.__XM.SOCK_ITEMS.find(x => x.pic === p); return [...need].every(t => it.tags.includes(t)); }).map(([, i]) => i), [pics, need]);
      if (Math.random() < .5) { const bad = pics.findIndex((_, i) => !okIdx.includes(i)); if (bad >= 0) { await tap(`.xsk >> nth=${bad}`); await W(1900); } }
      for (const i of okIdx) { await tap(`.xsk >> nth=${i}`); await W(500); }
      await W(3400); } } },
    xsnow: Object.fromEntries(['flake', 'mirror'].map(m => [m, async () => { const b = await box('.xsnowbox canvas');
      for (let k = 0; k < 3; k++) await dragTo([b.x + b.width * (.5 + k * .05), b.y + b.height * .2], [b.x + b.width * (.6 + k * .08), b.y + b.height * .45], 10);
      await tap('.xcol >> nth=1'); await dragTo([b.x + b.width * .3, b.y + b.height * .6], [b.x + b.width * .4, b.y + b.height * .8]); await tap('.xok'); }])),
    xbell: {
      song: async () => { for (let k = 0; k < 80; k++) { if (await page.evaluate(() => [...document.querySelectorAll('.xjnotes i')].every(i => i.classList.contains('on')))) break; await page.waitForSelector('.xjbells .bell.next', { timeout: 4000 }); await tap('.xjbells .bell.next'); await W(120); } },
      beat: async () => { const L = await page.evaluate(() => JSON.parse(localStorage.wt_settings).lvFix.xbell); const BEAT = L >= 3 ? 520 : 620;
        for (let q = 0; q < 3; q++) { const t0 = Date.now(); while (Date.now() - t0 < 12000) { const s = await said(); if (s.length && s[s.length - 1][0] === '換你搖搖看') break; await W(100); }
          const pat = await page.$$eval('.rhdots i', es => es.map(e => e.classList.contains('h') ? .5 : e.classList.contains('w') ? 2 : 1));
          const db = await box('.xsleigh'); for (const v of pat) { await tapAt(...ctr(db)); await W(v * BEAT - 50); }
          await page.evaluate(() => window.__saidList.push(['—']));
          await W(BEAT * 2.4 + 2700); } },
      pitch: async () => { for (let q = 0; q < 3; q++) { await W(q ? 1200 : 4800); await tap('#tray2 .qopt >> nth=0'); await W(500); if (!(await page.locator('#tray2 .qopt.right').count())) await tap('#tray2 .qopt >> nth=1'); await W(2900); } },
    },
    xword: {
      learn: async () => { for (let k = 0; k < 8; k++) { await tap(`.xwcards .lcard:visible >> nth=${k}`); await W(300); } },
      zh: async () => { for (let q = 0; q < 3; q++) { await W(700); const s = await lastSaid(/^哪一個是/); const zh = s[1];
        const i = await page.evaluate((zh) => { const w = window.__XM.XWORDS.find(x => x.zh === zh); return [...document.querySelectorAll('#tray2 .qopt')].findIndex(b => b.innerHTML === w.pic); }, zh);
        if (i >= 0) await tap(`#tray2 .qopt >> nth=${i}`); // 圖是 SVG 時 innerHTML 會不一樣，就一個一個試
        else { const n = await page.locator('#tray2 .qopt').count(); for (let k = 0; k < n; k++) { await tap(`#tray2 .qopt >> nth=${k}`); await W(400); if (await page.locator('#tray2 .qopt.right').count()) break; } }
        await W(2900); } },
      en: async () => { for (let q = 0; q < 3; q++) { await W(700); const en = await page.evaluate(() => Object.keys(window.__saidSet).filter(k => k.startsWith('EN:')).pop());
        // 找不到就一個一個試
        const n = await page.locator('#tray2 .qopt').count(); for (let k = 0; k < n; k++) { await tap(`#tray2 .qopt >> nth=${k}`); await W(400); if (await page.locator('#tray2 .qopt.right').count()) break; }
        await W(2700); } },
    },
  };
  const R = {};
  for (const [g, modes] of Object.entries(XM)) {
    if (ONLY && !ONLY.includes(g)) continue;
    R[g] = { plays: 0, done: 0, fail: [], secs: [] };
    const REPS = REPS0 || Math.ceil(52 / (LVS.length * modes.length)); // 每款至少 52 局
    for (const L of LVS) for (const m of modes) for (let r = 0; r < REPS; r++) {
      await page.goto(BASE + '?xmas=1');
      await page.evaluate(([g, L]) => { localStorage.setItem('wt_settings', JSON.stringify({ rec: 'C', enRec: 'K', music: 'off', v3: true, lvFix: { [g]: L } })); localStorage.setItem('wt_session', JSON.stringify({ end: Date.now() + 3 * 3600e3, warned: true })); }, [g, L]);
      await page.reload(); await W(800);
      await tap('#startBtn'); await W(500); await tap('.tile[data-g="xmas"]'); await W(650); await tap('.tile[data-g="xmas"]'); await W(700);
      await tap(`.xmtile[data-g="${g}"]`); await W(650); await tap(`.xmtile[data-g="${g}"]`); await W(900);
      const mi = XM0[g].indexOf(m); if (mi > 0) { await tap(`.seg button >> nth=${mi}`); await W(900); }
      const t0 = Date.now(); R[g].plays++;
      try { await S[g][m](); const ok = await waitDone(m === "song" ? 45000 : 20000); if (ok) R[g].done++; else { R[g].fail.push(`${m} L${L}: 沒有完成`); await page.screenshot({ path: `${OUT}/x-${DEV}-${g}-${m}-L${L}-fail.png` }); } }
      catch (e) { R[g].fail.push(`${m} L${L}: ${e.message.split('\n')[0]}`); await page.screenshot({ path: `${OUT}/x-${DEV}-${g}-${m}-L${L}-err.png` }); }
      R[g].secs.push(Math.round((Date.now() - t0) / 1000));
      if (r === 0 && L === 2) await page.screenshot({ path: `${OUT}/x-${DEV}-${g}-${m}-done.png` });
      // 回聖誕村按鈕要在
      if (await done()) { const hub = await page.locator('.xmback').count(); if (!hub) R[g].fail.push(`${m} L${L}: 結束畫面沒有回聖誕村`); }
      Object.assign(R.__said = R.__said || {}, await page.evaluate(() => window.__saidSet));
    }
    fs.writeFileSync(`${OUT}/xsolve-${DEV}-${g}.json`, JSON.stringify({ [g]: R[g], errs: [...new Set(errs)], said: R.__said }, null, 1));
    console.log(g, JSON.stringify({ plays: R[g].plays, done: R[g].done, fail: R[g].fail.length, avgSec: Math.round(R[g].secs.reduce((a, b) => a + b, 0) / R[g].secs.length) }));
  }
  R.__errs = [...new Set(errs)];
  fs.writeFileSync(`${OUT}/xsolve-${DEV}.json`, JSON.stringify(R, null, 1));
  console.log('errors', JSON.stringify(R.__errs));
  await browser.close();
})();
