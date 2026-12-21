import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const file = name => new URL(name, import.meta.url)
const source = await readFile(file('../../assets/colour-by-number.svg'), 'utf8')
const pattern = /id="([^"]+)" data-pigment="([1-5])"/g
const palette = ['#288347', '#A6CC38', '#FFD438', '#D83B3B', '#8B522F']
const regions = Array.from(source.matchAll(pattern), ([, id, n]) => ({ id, pigment: Number(n) }))
if (regions.length !== 18) throw Error('Check region counts and expected scores')
const json = (name, data) => writeFile(file(name), JSON.stringify(data, null, 2) + '\n')
await json('regions.json', { palette, regions })

// Values 1–5 index the authorised pigments, 0 leaves paper visible.
const ideal = regions.map(r => r.pigment)
const purple = '#824FC2'
const spill = Array.from({length: 12}, (_, i) =>
  `<path stroke="${palette[i%2]}" stroke-width="4" d="M ${40-i} ${105+5*i} l 140 5"/>`).join('')
const stripes = palette.map((fill,i) =>
  `<pattern id="ink${i+1}" width="1" height="4" patternUnits="userSpaceOnUse">
    <rect width="1" height="3" fill="${fill}"/></pattern>`).join('')
const crayons = palette.map((fill,i) =>
  `<path fill="${fill}" transform="translate(${30*i+28} 30)" d="M0 18 L8 0 L16 18 V120 H0 Z"/>`).join('')
const cases = [
  ['blank', ideal.map(()=>0)],
  ['one', ideal.map((p,i)=>i===0?p:0)],
  ['half', ideal.map((p,i)=>i%2?p:0)],
  ['wrong-palette', ideal.map(()=>purple)],
  ['unauthorised', ideal.map(p=>p===4?purple:p)],
  ['swapped', ideal.map(p=>p%5+1)],
  ['small-omission', ideal.map((p,i)=>i===17?0:p)],
  ['outside-lines', ideal, { background: spill, craft: 25 }],
  ['uneven', ideal, { coverage: 0.75, craft: 50 }],
  ['ideal', ideal],
  ['rotation', ideal, { robust: true, angle: 15 }],
  ['poor-lighting', ideal, { robust: true, brightness: 0.42 }],
  ['occlusion', ideal, { robust: true, obscure: true }],
  ['unrelated', null, { robust: true, scene: '<circle fill="#37639b" cx="95" cy="95" r="62"/>' }],
  ['crayons', null, { robust: true, scene: crayons }]
]

function expected(fills, { coverage = 1, craft = 100, obscure }) {
  if (!fills || obscure) return null
  const count = fills.filter(Boolean).length
  const fraction = n => count ? Math.round(100*n/count) : 0
  return {
    completeness: Math.round(100*count*coverage/18),
    mapping: fraction(fills.filter((p,i)=>p===ideal[i]).length),
    palette: fraction(fills.filter(p=>palette[p-1]).length),
    craftsmanship: count ? craft : 0
  }
}

function artwork(fills, options) {
  if (options.scene) return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="748" viewBox="0 0 192 187"><rect width="192" height="187" fill="white"/>${options.scene}</svg>`
  let i = 0
  return source.replace('<svg ', '<svg width="768" height="748" ')
    .replace('<g id="regions"', `<defs>${stripes}</defs>${options.background || ''}<g id="regions"`)
    .replace(pattern, attr => {
      const p = fills[i++]
      const ink = options.coverage ? `url(#ink${p})` : palette[p-1] || p || 'white'
      return `${attr} fill="${ink}"`
    })
    .replace('</svg>', options.obscure ? '<rect y="50" width="192" height="137" fill="#ddd"/></svg>' : '</svg>')
}

const manifest = []
const tiles = []
for (const [id, fills, options = {}] of cases) {
  const scores = expected(fills, options)
  manifest.push({id, set: options.robust ? 'robustness' : 'core',
    evidence: scores ? 'sufficient' : 'insufficient', scores, fills})
  const image = sharp(Buffer.from(artwork(fills, options)))
  if (options.angle) image.rotate(options.angle, {background:'white'})
  if (options.brightness) image.modulate({brightness: options.brightness})
  const png = await image.png().toBuffer()
  await writeFile(file(id+'.png'), png)
  const left = (tiles.length/2%5)*240
  const top = Math.floor(tiles.length/10)*260
  const input = await sharp(png).resize(222,220,{fit:'contain',background:'white'}).toBuffer()
  tiles.push({input,left:left+9,top:top+5}, {left,top:top+225,input:Buffer.from(
    `<svg width="240" height="32" xmlns="http://www.w3.org/2000/svg"><text x="120" y="21" text-anchor="middle" font-family="sans-serif" font-size="17">${id}</text></svg>`)})
}
await json('manifest.json', manifest)
const sheet = await sharp({create:{width:1200,height:780,channels:3,background:'#faf6ea'}})
  .composite(tiles).png().toBuffer()
await writeFile(file('contact.png'), sheet)
