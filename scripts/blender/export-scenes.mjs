// Graded scenes, depth maps and sprites to the site: node scripts/blender/export-scenes.mjs <work folder>
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import sharp from 'sharp'
const d = process.argv[2]
mkdirSync('public/sprites', { recursive: true })
for (const f of readdirSync(`${d}/p`).filter((f) => f.endsWith('-out.png'))) {
  const n = f.slice(0, -8)
  for (const w of [1600, 800]) await sharp(`${d}/p/${f}`).resize(w).webp({ quality: w === 1600 ? 78 : 72, effort: 6 }).toFile(`public/art/${n}-${w}.webp`)
  if (existsSync(`${d}/p/${n}-d.png`) && !['map', 'duel'].includes(n)) await sharp(`${d}/p/${n}-d.png`).resize(800).greyscale().webp({ quality: 70 }).toFile(`public/art/${n}-d-800.webp`)
}
for (const f of readdirSync(`${d}/s`).filter((f) => f.endsWith('.png'))) await sharp(`${d}/s/${f}`).resize(480).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile(`public/sprites/${f.slice(0, -4)}.webp`)
// the moon alone, masked to its disc (radius .26 * .93 of the width)
const r = Math.round(0.26 * 0.93 * 1920)
await sharp(`${d}/p/moon.png`).extract({ left: 960 - r, top: 540 - r, width: r * 2, height: r * 2 }).resize(720, 720).composite([{ input: Buffer.from('<svg width="720" height="720"><circle cx="360" cy="360" r="357"/></svg>'), blend: 'dest-in' }]).webp({ quality: 84 }).toFile('public/sprites/moon.webp')
// rooftop pieces, cut from the hero and temple renders
const roof = await sharp(`${d}/night/hero-night-fore.png`).extract({ left: 1150, top: 864, width: 290, height: 203 }).png().toBuffer()
await sharp(roof).flatten({ background: '#0b1020' }).modulate({ brightness: 1.25 }).resize(300, 210).webp({ quality: 82 }).toFile('public/sprites/roof.webp')
await sharp(`${d}/p/temple-out.png`).extract({ left: 944, top: 438, width: 186, height: 186 }).resize(300, 300).modulate({ brightness: 0.5, saturation: 0.55 }).webp({ quality: 80 }).toFile('public/sprites/wall.webp')
await sharp(`${d}/night/preview.png`).resize(1200, 675).extract({ left: 0, top: 22, width: 1200, height: 630 }).png({ palette: true, quality: 85 }).toFile('public/og.png')
