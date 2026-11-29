#!/usr/bin/env python3
# cmp.py <paint> [--sky=az,el] <name:photo:cam[:x0,y0,x1,y1]> ... : the real viewer from each photo's camera, beside the photo; crop in photo pixels
import os, sys, json, subprocess
from PIL import Image
REF=os.environ.get('EX30_REF','ref/hi')
paint=sys.argv[1]; rest=sys.argv[2:]; sky=[a for a in rest if a.startswith('--')]; specs=[s.split(':') for s in rest if not s.startswith('--')]
seen={}
for s in specs: seen.setdefault(s[2], s[0])
subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'vcam.mjs'),'vc',paint]+sky+['%s:%s'%(n,c) for c,n in seen.items()],check=True)
for s in specs:
    name,photo,camf=s[0],s[1],s[2]
    ph=Image.open(REF+'/'+photo).convert('RGB'); rd=Image.open('vc_%s.png'%seen[camf]).convert('RGB').resize(ph.size,Image.LANCZOS)
    if len(s)>3:
        box=tuple(int(v) for v in s[3].split(',')); ph=ph.crop(box); rd=rd.crop(box)
    vert = ph.size[0] > ph.size[1]*1.15
    w=1100 if vert else 800; h=int(ph.size[1]*w/ph.size[0])
    ph=ph.resize((w,h),Image.LANCZOS); rd=rd.resize((w,h),Image.LANCZOS)
    sheet=Image.new('RGB',(w,h*2) if vert else (w*2,h))
    sheet.paste(ph,(0,0)); sheet.paste(rd,(0,h) if vert else (w,0))
    sheet.save('cmp_%s.jpg'%name,quality=88); print('cmp_%s.jpg'%name,sheet.size)
