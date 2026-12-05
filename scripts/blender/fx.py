"""Numpy helpers shared by the sky painter and the compositor. Images are float arrays, top row first."""
import numpy as np
import bpy
W, H = 1920, 1080
import os
MOON = tuple(float(x) for x in os.environ.get('MOON', '0.719,0.258,0.07').split(','))  # centre x, centre y, radius as a share of the width; the site's moon click area uses the same numbers

def grid(w=W, h=H):
    return np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h)

class Noise:
    def __init__(self, seed, n=256):
        self.n, self.t = n, np.random.default_rng(seed).random((n, n)).astype(np.float32)
    def at(self, x, y):
        xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
        fx, fy = x - xi, y - yi
        fx, fy = fx * fx * fx * (fx * (fx * 6 - 15) + 10), fy * fy * fy * (fy * (fy * 6 - 15) + 10)
        n, t = self.n, self.t
        a, b = t[yi % n, xi % n], t[yi % n, (xi + 1) % n]
        c, d = t[(yi + 1) % n, xi % n], t[(yi + 1) % n, (xi + 1) % n]
        return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
    def fbm(self, x, y, octaves=6, gain=.5, ridge=False):
        s, a, tot = 0, 1, 0
        for i in range(octaves):
            v = self.at(x * 2 ** i + i * 37.2, y * 2 ** i + i * 17.7)
            s = s + a * ((1 - abs(2 * v - 1)) ** 2 if ridge else v)
            tot += a
            a *= gain
        return s / tot

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def blur(img, sigma):
    """Gaussian blur through the FFT, with edge padding."""
    if img.ndim == 3:
        return np.stack([blur(img[..., i], sigma) for i in range(img.shape[2])], -1)
    p = int(sigma * 3) + 1
    a = np.pad(img, p, mode='edge')
    fy, fx = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None]
    out = np.fft.irfft2(np.fft.rfft2(a) * np.exp(-2 * (np.pi * sigma) ** 2 * (fx ** 2 + fy ** 2)), a.shape)
    return out[p:-p, p:-p]

def load(path):
    im = bpy.data.images.load(str(path), check_existing=False)
    im.colorspace_settings.name = 'Non-Color'
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32)
    im.pixels.foreach_get(a)
    return a.reshape(im.size[1], im.size[0], 4)[::-1].copy()

def save(path, rgb, alpha=None):
    """rgb is display-referred, 0 to 1."""
    h, w = rgb.shape[:2]
    out = np.ones((h, w, 4), np.float32)
    out[..., :3] = np.clip(rgb, 0, 1)
    if alpha is not None:
        out[..., 3] = np.clip(alpha, 0, 1)
    im = bpy.data.images.new('o', w, h, alpha=True, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color'
    im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(out[::-1].ravel())
    im.filepath_raw, im.file_format = str(path), 'PNG'
    im.save()

def film(c):
    """Filmic curve (ACES fit, softened), linear to display."""
    c = np.maximum(c, 0) * .8
    c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14)
    lum = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True)
    c = np.clip(lum + (c - lum) * .94, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
