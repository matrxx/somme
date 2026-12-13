// Converts the Runway originals in raw/ into web-sized assets in public/media.
import sharp from 'sharp'
import { readdirSync } from 'node:fs'
const cut = ['pillow_white', 'pillow_stripe', 'pillow_oat', 'cloud_puff', 'cloud_bank', 'feather', 'wool', 'flax']
for (const f of readdirSync('raw').filter((f) => f.endsWith('.png'))) {
  const n = f.replace('.png', '')
  const img = sharp(`raw/${f}`)
  if (cut.includes(n)) {
    const w = n.startsWith('cloud') ? 2000 : 1100
    await img.trim({ threshold: 1 }).resize({ width: w, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 90 }).toFile(`public/media/${n}.webp`)
  } else {
    await img.resize({ width: 1500, height: 1500, fit: 'inside' }).jpeg({ quality: 80, mozjpeg: true }).toFile(`public/media/${n}.jpg`)
  }
}
// contact sheet for review (on a sky-blue ground, to judge the cutouts)
const files = readdirSync('public/media')
const tiles = await Promise.all(files.map((f) => sharp(`public/media/${f}`).resize(300, 300, { fit: 'contain', background: '#9fcbea' }).flatten({ background: '#9fcbea' }).png().toBuffer()))
await sharp({ create: { width: 1500, height: 900, channels: 3, background: '#9fcbea' } })
  .composite(tiles.map((input, i) => ({ input, left: (i % 5) * 300, top: Math.floor(i / 5) * 300 })))
  .jpeg().toFile(process.argv[2])
console.log(files.join(' '))
