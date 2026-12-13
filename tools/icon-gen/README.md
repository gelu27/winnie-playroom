# 擬真圖示產生工具

用開源模型 SDXL-Turbo（Stability AI Community License）在電腦上畫圖，rembg（isnet-general-use）去背，輸出 webp：

- `img/menu/<遊戲id>.webp`：選單圖示（256 px）
- `img/e/<emoji 碼位>.webp`：遊戲裡的貼紙圖（192 px，例如 🐈‍⬛ → `1f408-200d-2b1b.webp`）

```bash
python3 -m venv /tmp/gen && /tmp/gen/bin/pip install torch diffusers transformers accelerate pillow rembg onnxruntime
cd tools/icon-gen
SEED=3 /tmp/gen/bin/python run.py          # 畫圖到 raw/（menu.json、subj.json 是提示詞）
/tmp/gen/bin/python post.py                # 去背、裁切、降一點彩度 → out/
python3 install.py                         # 複製到 img/，並更新 index.html 的 PHOTO / MENU_PHOTO 清單
```

畫壞的圖：刪掉 raw/ 裡那張，換提示詞或 SEED 再跑。`install.py` 的 DROP 是畫不好、改用水彩 SVG 的 emoji。
日文五十音、注音、砂紙數字、數字連連看的圖是空白積木／板子再用程式寫上字（模型不會寫字）。
