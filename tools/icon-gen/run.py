import torch, json, os, sys
from diffusers import AutoPipelineForText2Image
torch.set_num_threads(4)
p=AutoPipelineForText2Image.from_pretrained('stabilityai/sdxl-turbo', torch_dtype=torch.float32)
p.set_progress_bar_config(disable=True)
STY="realistic soft painted illustration of {s}, whole subject fully visible and centered with wide empty margin, natural proportions, gentle muted natural colors, soft light, plain light cream background, children's encyclopedia illustration, no text"
jobs=[]
for k,v in json.load(open('menu.json')).items(): jobs.append(('menu_'+k,v))
for k,v in json.load(open('subj.json')): jobs.append(('e_'+'-'.join(f'{ord(c):x}' for c in k),v))
if len(sys.argv)>1: jobs=[j for j in jobs if j[0] in sys.argv[1:]]
os.makedirs('raw',exist_ok=True)
for name,s in jobs:
  f=f'raw/{name}.png'
  if os.path.exists(f): continue
  seed=int(os.environ.get('SEED','3'))
  im=p(STY.format(s=s), num_inference_steps=1, guidance_scale=0.0, width=512, height=512, generator=torch.Generator().manual_seed(seed)).images[0]
  im.save(f); print(name,flush=True)
