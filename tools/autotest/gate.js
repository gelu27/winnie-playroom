// 讀自動試玩的結果，整理成表格（給 GitHub 的「摘要」頁看），有嚴重問題時結束碼為 1。
// 嚴重問題＝程式錯誤（PAGEERROR / console error / jserr）、檔案載入失敗（4xx/5xx）、語音檔載入失敗、卡住。
// 用法：node tools/autotest/gate.js <results.json>
const fs = require('fs');
const file = process.argv[2];
const R = JSON.parse(fs.readFileSync(file, 'utf8'));
const rows = [], bad = [];
for (const [g, r] of Object.entries(R)) {
  const errs = [...(r.jserr || []), ...(r.net || [])];
  const audioErr = r.audioErr || [];
  const stuck = r.stuck || [];
  const ok = !errs.length && !audioErr.length && !stuck.length;
  rows.push(`| ${ok ? '✅' : '❌'} | ${r.name || g} | ${r.actions} | ${r.noReact} | ${stuck.length} | ${errs.length} | ${audioErr.length} | ${Object.keys(r.tts || {}).length} |`);
  if (!ok) bad.push(`### ${r.name || g}（${g}）\n` + [...errs.slice(0, 5).map(e => '- 錯誤：' + e), ...audioErr.slice(0, 5).map(e => '- 語音載入失敗：' + e), ...stuck.map(s => '- 卡住：' + s)].join('\n'));
}
let md = `| 結果 | 遊戲 | 操作次數 | 沒反應 | 卡住 | 程式錯誤 | 語音失敗 | 改用裝置語音的句子 |\n|---|---|---|---|---|---|---|---|\n${rows.join('\n')}\n`;
if (bad.length) md += `\n## 有問題的遊戲\n\n${bad.join('\n\n')}\n`;
console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 自動試玩（模擬 iPad）\n\n${md}\n`);
process.exit(bad.length ? 1 : 0);
