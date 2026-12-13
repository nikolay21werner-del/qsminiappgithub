"""Trim Blender alpha margins and package small WebP originals for the app."""
from pathlib import Path
from PIL import Image,ImageFilter
source=Path('/tmp/monteir-forge')
target=Path(__file__).resolve().parents[1]/'assets/monteir-forge'
target.mkdir(exist_ok=True,parents=True)
for basename in ('portal','image','video','voice','music','tools','services'):
    im=Image.open(source/(basename+'.png')).convert('RGBA')
    mask=im.getchannel('A')
    box=mask.point(lambda x:255 if x>16 else 0).getbbox()
    x0,y0,x1,y1=box
    im=im.crop((max(0,x0-7),max(0,y0-7),min(im.width,x1+7),min(im.height,y1+7)))
    if basename!='portal':
        im.thumbnail((300,235),Image.Resampling.LANCZOS)
    im.save(target/(basename+'.webp'),'WEBP',quality=84 if basename=='portal' else 82,method=6)
