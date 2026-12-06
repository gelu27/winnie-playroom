// 走迷宮、猜猜另一半：照「小孩會怎麼玩」的自動試玩（2026-12）
// 走迷宮用 4 種手法：慢慢拖、快快拖（會切到角落）、從角色旁邊開始拖、一下一下點；記錄有沒有走到、花多久、碰幾下
// 猜猜另一半：照語音判斷答案（答對率約 75%，模擬小孩有時猜錯），看難度有沒有往上升、題目有沒有重複
// 用法：python3 -m http.server 8765 之後，REPS=15 node tools/autotest/msolve.js（ONLY=maze 或 half；BASE 可換別的網址比較新舊版）
const { chromium, devices } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/index.html';
const REPS = +(process.env.REPS || 15), DEV = process.env.DEV || 'ipad';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : ['maze', 'half'];
const LVS = process.env.LVS ? process.env.LVS.split(',').map(Number) : [1, 2, 3, 4];
const OUT = process.env.OUT || __dirname + '/out';
fs.mkdirSync(OUT, { recursive: true });
const rnd = (a, b) => a + Math.random() * (b - a);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...(DEV === 'ipad' ? devices['iPad Pro 11 landscape'] : devices['Pixel 7 landscape']), deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page);
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(m.text().slice(0, 200)); });
  const W = (ms) => page.waitForTimeout(ms);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })) });
  const tapAt = async (x, y) => { await touch('touchStart', [[x, y]]); await W(60); await touch('touchEnd', []); };
  const box = async (sel) => (await page.locator(sel).count()) ? page.locator(sel).first().boundingBox() : null;
  const tap = async (sel) => { await W(400); const b = await box(sel); if (!b) throw new Error('沒有 ' + sel); await tapAt(b.x + b.width / 2, b.y + b.height / 2); };
  const done = () => page.evaluate(() => !!document.querySelector('#again2'));
  await page.addInitScript(() => { window.__saidList = []; window.__tts = []; window.__sayHook = (p) => { window.__saidList.push(p.join('')); }; if (window.speechSynthesis) { const sp = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { window.__tts.push(u.text); try { sp(u); } catch {} }; } });
  const enter = async (g, L, extra = {}) => {
    await page.goto('about:blank'); await page.goto(BASE);
    await page.evaluate(([g, L, extra]) => { localStorage.setItem('wt_settings', JSON.stringify({ rec: 'C', enRec: 'K', music: 'off', v3: true, tiles: [g], ...(L ? { lvFix: { [g]: L } } : {}), ...extra })); localStorage.setItem('wt_session', JSON.stringify({ end: Date.now() + 3 * 3600e3, warned: true })); }, [g, L, extra]);
    await page.reload(); await W(1200);
    await tap('#startBtn'); await W(500); await tap(`.tile[data-g="${g}"]`); await W(650); await tap(`.tile[data-g="${g}"]`); await W(1200);
  };
  const res = { maze: [], half: [] };

  // ---------- 走迷宮 ----------
  // 從畫面上的牆算出正確路線（新舊版都適用）
  const mazeInfo = () => page.evaluate(() => {
    const svg = document.querySelector('svg.maze'), vb = svg.viewBox.baseVal, r = svg.getBoundingClientRect(), C = 100;
    const Wd = Math.round((vb.width - 16) / C), Ht = Math.round((vb.height - 16) / C), walls = new Set();
    svg.querySelectorAll('.mwall path').forEach(p => { const m = p.getAttribute('d').match(/M(\d+) (\d+)([vh])/); walls.add(m[3] + (+m[1] / C) + ',' + (+m[2] / C)); });
    const open = (x, y, nx, ny) => { if (nx < 0 || ny < 0 || nx >= Wd || ny >= Ht) return false; if (nx > x) return !walls.has('v' + (x + 1) + ',' + y); if (nx < x) return !walls.has('v' + x + ',' + y); if (ny > y) return !walls.has('h' + x + ',' + (y + 1)); return !walls.has('h' + x + ',' + y); };
    const prev = { '0,0': null }, q = [[0, 0]];
    while (q.length) { const [x, y] = q.shift(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (open(x, y, a, b) && !((a + ',' + b) in prev)) { prev[a + ',' + b] = x + ',' + y; q.push([a, b]); } }
    const path = []; let k = (Wd - 1) + ',' + (Ht - 1); while (k) { path.unshift(k.split(',').map(Number)); k = prev[k]; }
    const deg = (x, y) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => open(x, y, a, b)).length;
    const s = r.width / vb.width;
    return { walls: [...walls], W: Wd, H: Ht, path, junc: path.map(([x, y], i) => i > 0 && i < path.length - 1 && deg(x, y) > 2), ox: r.left - vb.x * s, oy: r.top - vb.y * s, cs: C * s };
  });
  // 角色現在在哪一格、從那裡到終點怎麼走
  const curCell = async (m) => { const c = await page.evaluate(() => { const g = document.querySelector('.mwho'); const r = g.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); return [Math.floor((c[0] - m.ox) / m.cs), Math.floor((c[1] - m.oy) / m.cs)]; };
  const route = (m, [sx, sy]) => { const prev = { [sx + ',' + sy]: null }, q = [[sx, sy]];
    while (q.length) { const [x, y] = q.shift(); for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (m.open(x, y, a, b) && !((a + ',' + b) in prev)) { prev[a + ',' + b] = x + ',' + y; q.push([a, b]); } }
    const out = []; let k = (m.W - 1) + ',' + (m.H - 1); while (k) { out.unshift(k.split(',').map(Number)); k = prev[k]; } return out; };
  const scr = (m, x, y) => [m.ox + (x + .5) * m.cs, m.oy + (y + .5) * m.cs];
  const STYLES = {
    // 慢慢拖：手指會抖，偏離中心最多 0.3 格
    slow: async (m) => { const pts = m.path.map(([x, y]) => scr(m, x + rnd(-.3, .3), y + rnd(-.3, .3))); await touch('touchStart', [pts[0]]);
      for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 8; k++) { await touch('touchMove', [[pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 8, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 8]]); await W(rnd(25, 45)); }
      await touch('touchEnd', []); return 1; },
    // 快快拖：轉彎會直接切斜線，每格只花 80ms 左右
    fast: async (m) => { const pts = m.path.filter((p, i) => i === 0 || i === m.path.length - 1 || Math.random() < .6).map(([x, y]) => scr(m, x + rnd(-.25, .25), y + rnd(-.25, .25))); await touch('touchStart', [pts[0]]);
      for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 4; k++) { await touch('touchMove', [[pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 4, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 4]]); await W(20); }
      await touch('touchEnd', []); return 1; },
    // 沒按在角色上：從旁邊半格到一格的地方開始拖
    off: async (m) => { if (m.path.length < 2) return 0; const [a, b] = m.path[1]; const st = scr(m, rnd(-.2, .6) + (a > 0 ? .5 : 0), rnd(-.2, .6) + (b > 0 ? .5 : 0)); const pts = [st, ...m.path.slice(1).map(([x, y]) => scr(m, x + rnd(-.3, .3), y + rnd(-.3, .3)))]; await touch('touchStart', [pts[0]]);
      for (let i = 1; i < pts.length; i++) for (let k = 1; k <= 6; k++) { await touch('touchMove', [[pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k / 6, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k / 6]]); await W(30); }
      await touch('touchEnd', []); return 1; },
    // 一下一下點：點路線上 1–3 格之後的地方（偶爾點錯方向）
    tap: async (m) => { let n = 0; const t0 = Date.now();
      while (!(await done()) && Date.now() - t0 < 30000 && n < 40) {
        const cell = await curCell(m);
        const rest = route(m, cell);
        let [x, y] = rest[Math.min(rest.length - 1, 1 + Math.floor(Math.random() * 3))] || m.path[m.path.length - 1];
        if (Math.random() < .12) { x = Math.floor(Math.random() * m.W); y = Math.floor(Math.random() * m.H); }
        await tapAt(...scr(m, x + rnd(-.3, .3), y + rnd(-.3, .3))); n++; await W(rnd(500, 1100));
      } return n; },
  };
  if (ONLY.includes('maze')) for (const L of LVS) for (const st of Object.keys(STYLES)) for (let r = 0; r < REPS; r++) {
    if (r === 0 || Math.random() < .2) await enter('maze', L); else { const again = await box('#again2'); if (again) { await tapAt(again.x + again.width / 2, again.y + again.height / 2); await W(900); } else await enter('maze', L); }
    await W(300); const m = await mazeInfo(); const t0 = Date.now(); const ws = new Set(m.walls);
    m.open = (x, y, nx, ny) => { if (nx < 0 || ny < 0 || nx >= m.W || ny >= m.H) return false; if (nx > x) return !ws.has('v' + (x + 1) + ',' + y); if (nx < x) return !ws.has('v' + x + ',' + y); if (ny > y) return !ws.has('h' + x + ',' + (y + 1)); return !ws.has('h' + x + ',' + y); };
    let touches = await STYLES[st](m);
    // 第一下沒走到：小孩會再試（從角色現在的位置重新拖，最多 4 次）
    let tries = 1;
    while (!(await done()) && tries < 5 && st !== 'tap') { await W(1200); if (await done()) break;
      const cell = await curCell(m);
      await STYLES[st]({ ...m, path: route(m, cell) }); tries++; touches++; }
    for (let k = 0; k < 10 && !(await done()); k++) await W(300);
    const ok = await done();
    res.maze.push({ L, st, ok, ms: Date.now() - t0, touches, cells: m.path.length });
    if (r === 0) await page.screenshot({ path: `${OUT}/msolve-maze-L${L}-${st}.png` });
    console.error('maze', L, st, r, ok, touches);
  }

  // ---------- 猜猜另一半 ----------
  if (ONLY.includes('half')) for (const L of [0, ...LVS]) for (let r = 0; r < REPS; r++) {
    // L=0：不固定難度，從頭開始玩，看會不會自己升級
    if (r === 0) await enter('half', L || 0, L ? {} : { lv: { half: 2 } });
    const t0 = Date.now(); let q = 0, wrongs = 0; const seen = [];
    while (!(await done()) && q < 8 && Date.now() - t0 < 60000) {
      await W(700);
      const info = await page.evaluate(() => !document.querySelector('.qmain .halfpic') ? { n: 0 } : ({ n: document.querySelectorAll('#tray2 .qopt').length, ok: [...document.querySelectorAll('#tray2 .qopt')].findIndex(b => b.querySelector('.halfpic').dataset.n === document.querySelector('.qmain .halfpic').dataset.n), trap: !!document.querySelector('#tray2 .halfpic.Ls, #tray2 .halfpic.Ts'), name: document.querySelector('.qmain .halfpic').dataset.n, split: (document.querySelector('.halfbox') || {}).className || '', lv: JSON.parse(localStorage.wt_settings).lv?.half }));
      if (!info.n) continue;
      let k = info.ok;
      if (k < 0 || Math.random() < .25) { k = Math.floor(Math.random() * info.n); }
      const b = await page.locator('#tray2 .qopt').nth(k).boundingBox(); await tapAt(b.x + b.width / 2, b.y + b.height / 2);
      await W(500);
      const right = await page.evaluate(() => !!document.querySelector('#tray2 .qopt.right'));
      if (right) { q++; seen.push(info); await W(2600); } else wrongs++;
    }
    const ok = await done();
    res.half.push({ L, ok, q, wrongs, ms: Date.now() - t0, opts: seen.map(s => s.n), splits: seen.map(s => s.split.replace('halfbox', '').trim() || 'v'), names: seen.map(s => s.name), traps: seen.filter(s => s.trap).length, lv: await page.evaluate(() => JSON.parse(localStorage.wt_settings).lv?.half) });
    console.error('half', L, r, ok, q, wrongs);
    const again = await box('#again2'); if (again) { await tapAt(again.x + again.width / 2, again.y + again.height / 2); await W(900); } else await enter('half', L || 0);
    if (r === 0) await page.screenshot({ path: `${OUT}/msolve-half-L${L}.png` });
  }
  const tts = await page.evaluate(() => window.__tts);
  fs.writeFileSync(`${OUT}/msolve-${DEV}.json`, JSON.stringify({ res, errs, tts }, null, 1));
  // 摘要
  const sum = {};
  for (const x of res.maze) { const k = `maze L${x.L} ${x.st}`; sum[k] = sum[k] || { n: 0, ok: 0, ms: 0, touches: 0 }; sum[k].n++; sum[k].ok += x.ok; sum[k].ms += x.ms; sum[k].touches += x.touches; }
  for (const x of res.half) { const k = `half L${x.L}`; sum[k] = sum[k] || { n: 0, ok: 0, ms: 0, wrongs: 0 }; sum[k].n++; sum[k].ok += x.ok; sum[k].ms += x.ms; sum[k].wrongs += x.wrongs; }
  for (const [k, v] of Object.entries(sum)) console.log(k, `完成 ${v.ok}/${v.n}`, `平均 ${Math.round(v.ms / v.n / 100) / 10} 秒`, v.touches != null ? `平均碰 ${Math.round(v.touches / v.n * 10) / 10} 下` : `答錯 ${v.wrongs}`);
  console.log('錯誤', errs.length, errs.slice(0, 5)); console.log('裝置語音', [...new Set(tts)].slice(0, 20));
  await browser.close();
})();
