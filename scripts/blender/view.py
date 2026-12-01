"""Quick look at one exr: blender -b -P view.py -- in.exr out.png [gain]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, OpenImageIO as oiio
from fx import save, film
i = oiio.ImageInput.open(sys.argv[-3]); a = np.asarray(i.read_image(format='float'))
for k in range(4):
    if i.seek_subimage(k, 0) and any('Combined' in c for c in i.spec().channelnames): a = np.asarray(i.read_image(k, 0, 0, 4, 'float'))
save(sys.argv[-2], film(a[..., :3] * float(sys.argv[-1]) + (1 - a[..., 3:]) * np.array([.05, .085, .16])))
