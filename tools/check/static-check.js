// 快速檢查（不用開瀏覽器，幾秒鐘）：
// 1. index.html 裡每段 <script> 都沒有語法錯誤
// 2. voice/manifest.json 是正確的 JSON
// 3. manifest 列出的每個語音檔都找得到（在資料夾裡，或在聲音包裡），聲音包大小對得上
// 用法：node tools/check/static-check.js   （有問題時結束碼為 1）
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const errs = [];
const warns = [];

// 1. 程式語法
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
let m, n = 0;
while ((m = re.exec(html))) {
  const attrs = m[1] || '';
  if (/\bsrc=/.test(attrs) || /type=["'](?!text\/javascript|module)[^"']*["']/.test(attrs)) continue;
  n++;
  const line = html.slice(0, m.index).split('\n').length;
  try { new vm.Script(m[2], { filename: `index.html（第 ${line} 行開始的 script）` }); }
  catch (e) { errs.push(`程式語法錯誤：index.html 第 ${line} 行開始的 script：${e.message}`); }
}

// 2. manifest
let man = null;
try { man = JSON.parse(fs.readFileSync(path.join(ROOT, 'voice/manifest.json'), 'utf8')); }
catch (e) { errs.push('voice/manifest.json 不是正確的 JSON：' + e.message); }

// 3. 語音檔
if (man) {
  const packs = man.packs || {};
  for (const [k, pk] of Object.entries(packs)) {
    const f = path.join(ROOT, 'voice', pk.file);
    if (!fs.existsSync(f)) { errs.push(`聲音包不見了：voice/${pk.file}`); continue; }
    const size = fs.statSync(f).size;
    let end = 0;
    for (const [o, l] of Object.values(pk.idx)) end = Math.max(end, o + l);
    if (end > size) errs.push(`聲音包 voice/${pk.file} 比索引短（索引到 ${end}，檔案只有 ${size} bytes）`);
  }
  // 遊戲不下載超過 12 MB 的聲音包（index.html 的 PACK_MAX），這種聲音的每一句都要有單句檔
  const PACK_MAX = 12 * 1048576;
  const bigPack = (dir) => { const pk = packs[dir]; if (!pk) return false; let e = 0; for (const [o, l] of Object.values(pk.idx)) e = Math.max(e, o + l); return e > PACK_MAX; };
  const has = (dir, file) => fs.existsSync(path.join(ROOT, 'voice', dir, file)) || (!bigPack(dir) && !!(packs[dir] && packs[dir].idx[file]));
  const missing = {};
  const miss = (dir, text, file) => { (missing[dir] = missing[dir] || []).push(`${file}「${text}」`); };
  for (const v of man.voices || []) for (const [t, f] of Object.entries(man.zh || {})) if (!has(v, f)) miss(v, t, f);
  for (const [v, tbl] of Object.entries(man.zhv || {})) for (const [t, f] of Object.entries(tbl)) if (!has(v, f)) miss(v, t, f);
  // R（真人老師）只有部分單字，其餘用 K，所以只檢查 enR 列出的
  for (const v of man.enVoices || []) for (const [t, f] of Object.entries(v === 'R' ? man.enR || {} : man.en || {})) if (!has('en/' + v, f)) miss('en/' + v, t, f);
  // 日文（五十音）：voice/ja/ 單句檔
  for (const [t, f] of Object.entries(man.ja || {})) if (!fs.existsSync(path.join(ROOT, 'voice/ja', f))) miss('ja', t, f);
  for (const [dir, list] of Object.entries(missing)) {
    errs.push(`聲音 ${dir} 少了 ${list.length} 個檔案，例如：${list.slice(0, 5).join('、')}`);
  }
}

console.log(`檢查了 ${n} 段 script、${man ? Object.keys(man.packs || {}).length : 0} 個聲音包`);
for (const w of warns) console.log('⚠️ ' + w);
if (errs.length) { for (const e of errs) console.log('❌ ' + e); process.exit(1); }
console.log('✅ 沒有發現問題');
