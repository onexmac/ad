#!/usr/bin/env python3
# crop.py <out> <name:photo:x0,y0,x1,y1> ... : photo above (or beside) the last vcam render, cropped to a box in photo pixels
import os, sys
from PIL import Image
REF=os.environ.get('EX30_REF','ref/hi')
tiles=[]
for spec in sys.argv[2:]:
    name,photo,box=spec.split(':'); box=tuple(int(v) for v in box.split(','))
    ph=Image.open(REF+'/'+photo).convert('RGB'); rd=Image.open('vc_%s.png'%name).convert('RGB').resize(ph.size,Image.LANCZOS)
    ph=ph.crop(box); rd=rd.crop(box); w=760; h=int(ph.size[1]*w/ph.size[0])
    t=Image.new('RGB',(w*2+6,h),(255,0,255)); t.paste(ph.resize((w,h),Image.LANCZOS),(0,0)); t.paste(rd.resize((w,h),Image.LANCZOS),(w+6,0)); tiles.append(t)
H=sum(t.size[1] for t in tiles)+6*(len(tiles)-1); s=Image.new('RGB',(tiles[0].size[0],H),(255,0,255)); y=0
for t in tiles: s.paste(t,(0,y)); y+=t.size[1]+6
s.save(sys.argv[1],quality=87); print(sys.argv[1],s.size)
