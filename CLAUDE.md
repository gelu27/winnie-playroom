# Winnie Tai 遊戲室：給 Claude 的專案規則

以蒙特梭利為基礎的幼兒啟蒙遊戲網頁，給 3～5 歲小孩在 iPad 上用手指玩（也會在 Android 手機測試）。
網址：https://gelu27.github.io/winnie-playroom/ （GitHub Pages，main 分支）

## 溝通
- 所有回覆、說明、PR 描述、遊戲畫面文字，一律使用**繁體中文**（台灣用語）。
- 給家長操作步驟時：附連結、一步一步寫，要貼的指令或文字放在程式碼框裡。

## 檔案結構
- `index.html`：整個遊戲（HTML＋CSS＋JS 全在這一個檔案，約 1.4 MB）。不要拆檔、不要引入框架或建置工具。外部資源目前只有 Google Fonts 字型（連不上時退回系統字），不要再加其他 CDN 或外部服務。
- `voice/manifest.json`：句子 → 語音檔對照。`zh`＝四位姐姐共用、`zhv.C`＝只有姐姐 C 錄的新句子、`en`＝英文（K）、`packs`＝聲音包索引。
- `voice/<A|B|C|D|E|G|H>/zhNNN.mp3`、`voice/en/K/`、`voice/en/R/`、`voice/tg/`（台語）、`voice/*-pack.mp3`（聲音包；超過 12 MB 的包遊戲不下載，改播單句檔，所以單句檔一定要都在）。
- `tools/autotest/`：自動試玩（Playwright 模擬 iPad 觸控）。`tools/voice-check/`：發音檢查。`tools/check/`：快速檢查。

## 設計原則（不能破壞）
- **護眼**：低彩度柔和色、不閃爍、不用大面積亮白或高飽和紅。
- **倒數計時**：家長設定遊戲時間，時間到自動結束並提醒休息；休息時間內小孩不能自己重開。
- **家長鎖**：進設定要算算式解鎖，小孩亂按不能打開。
- **觸控**：按鈕至少 44×44 px（主要操作建議更大）、拖曳要容錯、不要需要雙擊或長按才能玩。
- **語音**：台灣口音、輕柔姐姐聲，目前預設「姐姐 C」。動物等詞彙唸中文＋英文。沒有錄音的句子會改用裝置語音（盡量避免）。
- **不複製真人聲音**：參考聲音只用開放授權（Common Voice CC0）的聲音，不模仿真實主持人或藝人。
- 不做任何原有遊戲、卡通角色或品牌的翻版；故事與角色要原創。
- 不收集任何資料、不放廣告；設定只存在 localStorage。

## 改動流程
1. 每次改完 `index.html` 或 `voice/manifest.json`，先跑快速檢查：
   ```bash
   node tools/check/static-check.js
   ```
2. 改到遊戲行為時，跑自動試玩（見 `tools/autotest/README.md`）：
   ```bash
   python3 -m http.server 8765 &
   ONLY=<遊戲id> N=20 node tools/autotest/play.js
   node tools/autotest/scen.js
   ```
3. 開 PR 後，GitHub Actions「自動試玩」會自動跑一遍，結果要是綠勾勾。
4. **新增遊戲合併前**：要先由 21 位專家團隊（AMI 蒙氏教師、兒童發展心理／職能治療、認知科學、特教、幼稚園老師、陪玩姐姐、家長、雙語語言學、中文系教授、兒童語音學、兒童文學、聽覺／音樂教育、地理、動物學、兒童人機互動、介面美術／流程、兒童美術教育、遊戲程式／效能、學習數據／AI、EdTech 評測、新遊戲產品團隊）模擬試玩，每款 50 次以上，提建議並修到沒問題，才請家長合併。
5. 合併一律由家長（gelu27）決定，不要自己合併。

## 語音錄製
- 用聯發科 BreezyVoice（開源）＋姐姐 C 參考音。新句子先只錄 C，放在 `zhv.C`。
- 新句子要做發音檢查（`tools/voice-check/`：Whisper 對齊＋Praat 聲調），每句錄 2～3 次用 `choose.py` 挑最好的；工具只是篩選，最後要人耳確認。
- BreezyVoice 同一句重跑結果一樣，重錄要換隨機種子。單字、短詞特別容易錄壞（沒聲音或太短）。
- 錄完要重做聲音包並更新 `manifest.json` 的 `packs` 索引，再跑快速檢查確認檔案都找得到。
