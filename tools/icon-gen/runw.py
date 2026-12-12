import torch, json, os, sys
from diffusers import AutoPipelineForText2Image
torch.set_num_threads(4)
p=AutoPipelineForText2Image.from_pretrained('stabilityai/sdxl-turbo', torch_dtype=torch.float32)
p.set_progress_bar_config(disable=True)
STY="soft watercolor painting of {s}, hand-painted, gentle pastel colors, Japanese storybook illustration, centered, isolated on pure white background, no scenery, no background details, no text"
OUT=os.environ.get('OUT','rawW'); os.makedirs(OUT,exist_ok=True)
jobs=[]
for k,v in json.load(open('menu.json')).items(): jobs.append(('menu_'+k,v))
for k,v in json.load(open('subj.json')): jobs.append(('e_'+'-'.join(f'{ord(c):x}' for c in k),v))
only=set(sys.argv[1:])
if only: jobs=[j for j in jobs if j[0] in only]
for name,s in jobs:
  f=f'{OUT}/{name}.png'
  if os.path.exists(f): continue
  im=p(STY.format(s=s), num_inference_steps=1, guidance_scale=0.0, width=512, height=512, generator=torch.Generator().manual_seed(int(os.environ.get('SEED','5')))).images[0]
  im.save(f); print(name,flush=True)
