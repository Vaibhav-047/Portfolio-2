"""Grades a transparent render to PNG: blender -b -P sprite.py -- in.exr out.png [gain]"""
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np, OpenImageIO as oiio
from fx import save, film
i = oiio.ImageInput.open(sys.argv[-3]); k = 0
while i.seek_subimage(k, 0):
    if any('Combined' in c for c in i.spec().channelnames): a = np.asarray(i.read_image(k, 0, 0, 4, 'float'))
    k += 1
save(sys.argv[-2], film(a[..., :3] / np.maximum(a[..., 3:], 1e-4) * float(sys.argv[-1])), a[..., 3])
