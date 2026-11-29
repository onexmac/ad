#!/usr/bin/env python3
# edge.py <name> <photo> [x0,y0,x1,y1] [width]: the last vcam render's edges, in red, over the photograph
import os, sys
from PIL import Image, ImageFilter
REF=os.environ.get('EX30_REF','ref/hi')
name,photo=sys.argv[1],sys.argv[2]
ph=Image.open(REF+'/'+photo).convert('RGB'); rd=Image.open('vc_%s.png'%name).convert('RGB').resize(ph.size,Image.LANCZOS)
e=rd.convert('L').filter(ImageFilter.FIND_EDGES).point(lambda v:255 if v>22 else 0)
out=Image.composite(Image.new('RGB',ph.size,(255,30,30)),ph,e)
if len(sys.argv)>3 and sys.argv[3]: out=out.crop(tuple(int(v) for v in sys.argv[3].split(',')))
w=int(sys.argv[4]) if len(sys.argv)>4 else 1400
out=out.resize((w,int(out.size[1]*w/out.size[0])),Image.LANCZOS); out.save('edge_%s.jpg'%name,quality=88); print('edge_%s.jpg'%name,out.size)
