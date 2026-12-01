// Rendered PNG layers to the site's WebP names: node scripts/blender/export.mjs <folder> <light>
import sharp from 'sharp'
const [dir, light] = process.argv.slice(2)
for (const l of ['sky', 'far', 'castle', 'mid', 'fore', 'sit']) for (const w of [1600, 800]) {
  await sharp(`${dir}/${l === 'sky' ? 'sky' : `hero-${light}-${l}`}.png`).resize(w).webp({ quality: l === 'sky' ? 84 : 80, alphaQuality: 88, effort: 6 }).toFile(`public/art/hero-${light}-${l}-${w}.webp`)
}
