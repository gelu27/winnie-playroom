import os,shutil,glob,re
import pathlib
R=str(pathlib.Path(__file__).resolve().parents[2])
DROP={'2601','1f302','1f58d','1f319','1f317','1f328','1f326','1f324','26c5','1f327','26c8'}
os.makedirs(R+'/img/e',exist_ok=True); os.makedirs(R+'/img/menu',exist_ok=True)
for f in glob.glob(R+'/img/e/*')+glob.glob(R+'/img/menu/*'): os.remove(f)
E=[];M=[]
for f in sorted(glob.glob('out/*.webp')):
  n=os.path.basename(f)[:-5]
  if n.startswith('menu_'): M.append(n[5:]); shutil.copy(f,f'{R}/img/menu/{n[5:]}.webp')
  else:
    h=n[2:]
    if h in DROP: continue
    E.append(h); shutil.copy(f,f'{R}/img/e/{h}.webp')
s=open(R+'/index.html',encoding='utf8').read()
s=re.sub(r"const MENU_PHOTO = '[^']*'", "const MENU_PHOTO = '"+' '.join(M)+"'", s)
s=re.sub(r"const PHOTO = '[^']*'", "const PHOTO = '"+' '.join(E)+"'", s)
open(R+'/index.html','w',encoding='utf8').write(s)
print(len(E),len(M))
