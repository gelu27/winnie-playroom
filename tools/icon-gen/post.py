import os, sys, glob
from PIL import Image, ImageEnhance
from rembg import new_session, remove
S=new_session('isnet-general-use')
os.makedirs('out',exist_ok=True)
for f in sorted(glob.glob('raw/*.png')):
  n=os.path.basename(f)[:-4]; o=f'out/{n}.webp'
  if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
  try: im=Image.open(f).convert('RGB')
  except Exception: continue
  im=ImageEnhance.Color(im).enhance(0.85)
  cut=remove(im,session=S,alpha_matting=False)
  a=cut.split()[3]; a=a.point(lambda v: 0 if v<16 else v); cut.putalpha(a)
  bb=cut.getbbox() or (0,0,512,512)
  cut=cut.crop(bb); w,h=cut.size; side=int(max(w,h)*1.06)
  can=Image.new('RGBA',(side,side),(0,0,0,0)); can.paste(cut,((side-w)//2,(side-h)//2))
  sz=256 if n.startswith('menu_') else 192
  can=can.resize((sz,sz),Image.LANCZOS)
  can.save(o,'WEBP',quality=80,method=6)
  print(n,flush=True)
