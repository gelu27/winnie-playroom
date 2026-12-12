import os, glob
from PIL import Image, ImageDraw, ImageEnhance
from rembg import new_session, remove
S=new_session('isnet-general-use')
os.makedirs('outW',exist_ok=True)
for f in sorted(glob.glob('rawW/*.png')):
  n=os.path.basename(f)[:-4]; o=f'outW/{n}.webp'
  if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
  try: im=Image.open(f).convert('RGB')
  except Exception: continue
  if n.startswith('menu_'):
    # 選單：水彩風景小方格，不去背，圓角裁切
    im=im.resize((256,256),Image.LANCZOS)
    m=Image.new('L',(256,256),0); ImageDraw.Draw(m).rounded_rectangle((0,0,255,255),40,fill=255)
    o2=Image.new('RGBA',(256,256),(0,0,0,0)); o2.paste(im,(0,0),m); o2.save(o,'WEBP',quality=82,method=6)
  else:
    im=ImageEnhance.Color(im).enhance(0.9)
    cut=remove(im,session=S,alpha_matting=False)
    a=cut.split()[3].point(lambda v: 0 if v<16 else v); cut.putalpha(a)
    bb=cut.getbbox() or (0,0,512,512); cut=cut.crop(bb); w,h=cut.size; side=int(max(w,h)*1.06)
    can=Image.new('RGBA',(side,side),(0,0,0,0)); can.paste(cut,((side-w)//2,(side-h)//2))
    can.resize((192,192),Image.LANCZOS).save(o,'WEBP',quality=80,method=6)
  print(n,flush=True)
