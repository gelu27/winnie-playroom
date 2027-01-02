# 素材來源與授權

Winnie Tai 遊戲室不放廣告、不收費、不收集資料。下面列出用到的外部素材與授權。
「待確認」的項目是目前儲存庫裡找不到來源紀錄的，請補上。

## 語音
| 路徑 | 內容 | 來源與授權 |
|---|---|---|
| `voice/A`～`D`、`E`、`G`、`H` | 姐姐中文語音 | 聯發科 BreezyVoice（Apache 2.0）合成；參考聲音取自 Mozilla Common Voice 台灣華語（CC0）。不模仿真實主持人或藝人。 |
| `voice/en/K/` | 英文單字（合成） | Kokoro-82M，聲音 af_heart（Apache 2.0） |
| `voice/ja/` | 日文五十音（假名與單字，合成） | Kokoro-82M，聲音 jf_tebukuro（Apache 2.0）；斷詞用 UniDic（BSD）。片假名與平假名同音，共用同一個檔。 |
| `voice/en/R/` | 英文單字（真人） | Wikimedia Commons／Wiktionary 錄音，逐字授權見 [`voice/en/R/CREDITS.md`](voice/en/R/CREDITS.md) |
| `voice/tg/` | 台語小教室 86 詞 | Meta `facebook/mms-tts-nan` 合成（**CC BY-NC 4.0**，限非商業使用）；白話字輸入見 `tools/tg-voice/poj.txt` |

## 音效與音樂
| 路徑 | 內容 | 來源與授權 |
|---|---|---|
| `sfx/*.mp3` | 10 種動物叫聲 | ESC-50 環境聲音資料集（K. J. Piczak, 2015，**CC BY-NC 3.0**，原始錄音來自 Freesound）。遊戲家長設定也有標示；個別片段的 Freesound 編號**待確認**。 |
| `music/*.mp3` | 背景音樂三首（森林小冒險、草原上的風箏、小河邊的午後） | 專案原創曲（2026-12-06 加入）；產生方式**待確認** |

## 圖像與字型
| 路徑 | 內容 | 來源與授權 |
|---|---|---|
| `index.html` 內的 SVG（選單圖示、`ICONS`、`STICKERS`、場景） | 水彩繪本風圖示 | 專案原創（程式繪製） |
| `img/e/*.webp` | 遊戲內貼紙圖 | SDXL-Turbo（Stability AI Community License）生成＋rembg 去背，見 `tools/icon-gen/` |
| `icons/` | App 圖示 | 專案原創 |
| Google Fonts「Huninn」（粉圓體） | 介面字型 | SIL Open Font License 1.1 |

## 注意
- 有 **NC（非商業）** 授權的素材：台語語音、動物叫聲。若日後要商業使用，這兩項要換掉。
- 新增素材時請同時更新這份清單。
