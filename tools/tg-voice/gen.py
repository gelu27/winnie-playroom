import sys, os, subprocess, torch, numpy as np, soundfile as sf
from transformers import VitsModel, AutoTokenizer
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
torch.manual_seed(0)
m = VitsModel.from_pretrained('facebook/mms-tts-nan'); t = AutoTokenizer.from_pretrained('facebook/mms-tts-nan')
words = [w.strip().replace('-', ' ') for w in open(os.path.join(os.path.dirname(__file__), 'poj.txt'), encoding='utf8') if w.strip()]
assert len(words) == 86, len(words)
for i, w in enumerate(words, 1):
    inp = t(w, return_tensors='pt')
    with torch.no_grad():
        wav = m(**inp).waveform[0].numpy()
    sr = m.config.sampling_rate
    # trim leading/trailing near-silence, keep 60 ms padding
    thr = max(np.abs(wav).max() * 0.02, 1e-4)
    idx = np.where(np.abs(wav) > thr)[0]
    if len(idx):
        a = max(idx[0] - int(0.06 * sr), 0); b = min(idx[-1] + int(0.06 * sr), len(wav))
        wav = wav[a:b]
    wav = wav / max(np.abs(wav).max(), 1e-6) * 0.8
    p = os.path.join(out, f'tg{i:03d}')
    sf.write(p + '.wav', wav.astype('float32'), sr)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p + '.wav', '-af', 'loudnorm=I=-18:TP=-2', '-b:a', '128k', p + '.mp3'], check=True)
    os.remove(p + '.wav')
    print(i, w, round(len(wav) / sr, 2), flush=True)
