// Optional measurements for uniformly lit, front-facing scans.
// Low confidence means abstain. A photograph can still be assessed visually.
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

const svg = await readFile(new URL('../assets/colour-by-number.svg', import.meta.url), 'utf8')
const regions = []
const mask = svg.replace(/id="([^"]+)" data-pigment="(\d)"/g, (attr,id,p) => {
  const value = 10 * regions.push({id, expected:Number(p), points:[]})
  return attr + ' fill="rgb('+[255,value,0]+')"'
}).replace('stroke-width="0.947"', 'stroke-width="2.3"')
  .replace('id="labels"', 'id="labels" stroke="black" stroke-width="1"')
const raster = text => sharp(Buffer.from(text), {density:144}).greyscale().raw().toBuffer()
const [labels, lines] = await Promise.all([sharp(Buffer.from(mask),{density:144}).removeAlpha().raw().toBuffer(),raster(svg.split('<g id="labels"')[0]+'</svg>')])
const width = 384, height = 374
const edges = [], paper = []
for (let i=0; i<lines.length; i++) {
  const point = [i%width-width/2+0.5, Math.floor(i/width)-height/2+0.5]
  if (lines[i]<30) edges.push(point)
  else if (labels[i*3+2]===255) paper.push(point)
  else if (labels[i*3]===255 && labels[i*3+2]===0) regions[labels[i*3+1]/10-1]?.points.push(point)
}

// The printed frame, captions and tree are separate ink components. The
// connected body (tiers, ornaments and trunk) excludes the detached star.
// Use each plausible body only to propose a transform, never as proof.
function bodies(darkness,w,h) {
  // Bridge short breaks in outlines (wax or JPEG artefacts). Only the
  // original pixels count towards bounds and template agreement.
  const unvisited = darkness.slice()
  for (let i=0;i<darkness.length;i++) {
    if (!darkness[i]) continue
    const x=i%w
    for(let row=Math.max(0,i-x-2*w);row<=Math.min((h-1)*w,i-x+2*w);row+=w)
      unvisited.fill(1,row+Math.max(0,x-2),row+Math.min(w,x+3))
  }
  const queue = new Int32Array(w*h)
  const boxes = []
  for (let start=0; start<unvisited.length; start++) {
    if (!unvisited[start]) continue
    unvisited[start]=0
    queue[0]=start
    let left=w,right=0,top=h,bottom=0,end=1
    for (let k=0;k<end;k++) {
      const pos=queue[k], x=pos%w, y=Math.floor(pos/w)
      if (darkness[pos]) {
        left=Math.min(left,x)
        right=Math.max(right,x)
        top=Math.min(top,y)
        bottom=Math.max(bottom,y)
      }
      for (let j=Math.max(0,y-1);j<=Math.min(h-1,y+1);j++) {
        for (let i=Math.max(0,x-1);i<=Math.min(w-1,x+1);i++) {
          const p=j*w+i
          if (!unvisited[p]) continue
          unvisited[p]=0
          queue[end++]=p
        }
      }
    }
    if (Math.min(right-left,bottom-top)>=150 && end>=500)
      boxes.push({left,right,top,bottom,size:end})
  }
  return boxes.sort((a,b)=>b.size-a.size).slice(0,6)
}

// The gap between the detached star and the first tier spans SVG y=37–44.
const star = edges.filter(([,y])=>y+height/2<80)
const bodyEdges = edges.filter(([,y])=>y+height/2>=80)
const trunk = edges.filter(([,y])=>y+height/2>330)
// Derive the projected outline box for each orientation from the reference.
const templates = Array.from({length:101}, (_,i)=>{
  const angle = (i-50)/2
  const c = Math.cos(angle*Math.PI/180), s = Math.sin(angle*Math.PI/180)
  function bounds(points) {
    const xs = points.map(([x,y])=>c*x-s*y)
    const ys = points.map(([x,y])=>s*x+c*y)
    const left = Math.min(...xs), right = Math.max(...xs)
    const top = Math.min(...ys), bottom = Math.max(...ys)
    return {dx:right-left,dy:bottom-top,cx:(left+right)/2,cy:(top+bottom)/2}
  }
  return {angle,c,s,...bounds(edges),body:bounds(bodyEdges)}
})

function align(data, w, h, white) {
  let left=w, right=0, top=h, bottom=0
  const darkness = new Uint8Array(w*h)
  for (let i=0;i<darkness.length;i++) {
    const level = Math.max(data[i*3],data[i*3+1],data[i*3+2])/white
    if (level>0.4) continue
    darkness[i] = 255*(1-level)
    const x=i%w, y=Math.floor(i/w)
    left=Math.min(left,x)
    right=Math.max(right,x)
    top=Math.min(top,y)
    bottom=Math.max(bottom,y)
  }
  if (Math.min(right-left,bottom-top)<150) return null
  let best = null
  const candidates = bodies(darkness,w,h)
  for (const {angle,c,s,dx,dy,cx,cy,body} of templates) {
    function compare(x0,y0,scale) {
      const pixel = (x,y) => {
        const col=Math.floor(x0+scale*(c*x-s*y)), row=Math.floor(y0+scale*(s*x+c*y))
        return col<0 || col>=w || row<0 || row>=h ? -1 : col+w*row
      }
      let hits=0, strength=0
      for (const [x,y] of edges) {
        const value = darkness[pixel(x,y)]
        if (value) { hits++; strength+=value }
      }
      if (hits > edges.length*0.7 && strength > (best?.strength || 0)) {
        // A match across the tiers alone can hide a cropped star or trunk.
        for (const group of [star,trunk]) {
          if (group.filter(([x,y])=>darkness[pixel(x,y)]).length < group.length*0.55) return
        }
        best = {index:(x,y)=>3*pixel(x,y),angle,strength}
      }
    }
    compare(w/2,h/2,w/(width*c+height*Math.abs(s)))
    const scale = (right-left+bottom-top)/(dx+dy)
    if (Math.abs(scale*dx-(right-left))<5)
      compare((left+right+1)/2-scale*cx,(top+bottom+1)/2-scale*cy,scale)
    for (const box of candidates) {
      const bw=box.right-box.left, bh=box.bottom-box.top
      const factor=(bw+bh)/(body.dx+body.dy)
      if (Math.abs(factor*body.dx-bw)>5) continue
      compare((box.left+box.right+1)/2-factor*body.cx,(box.top+box.bottom+1)/2-factor*body.cy,factor)
    }
  }
  return best
}

const palette = [[40,131,71],[166,204,56],[255,212,56],[216,59,59],[139,82,47]]
function classify(r,g,b,colours) {
  const max = Math.max(r,g,b)
  if (max > 190 && max-Math.min(r,g,b)<36) return 0
  let best = -1, distance = 80
  for (const [i,[a,c,d]] of colours.entries()) {
    const delta = Math.hypot(r-a,g-c,b-d)
    if (delta < distance) { best=i+1; distance=delta }
  }
  return best
}

export async function measure(buffer) {
  const {data,info} = await sharp(buffer,{limitInputPixels:24000000})
    .flatten({background:'white'}).resize(768,800,{fit:'inside'}).toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
  const samples = []
  for (let i=0;i<data.length;i+=99) samples.push(Math.min(data[i],data[i+1],data[i+2]))
  const white = samples.sort((a,b)=>a-b)[Math.floor(samples.length*0.9)]
  if (white<70) return null
  const fit = align(data,info.width,info.height,white)
  if (!fit) return null
  // A large dark obstruction can overlap many expected lines. Require
  // contrast between the outline and the interiors before using the masks.
  let shaded=0, total=0
  for (const {points} of regions) {
    for (const [x,y] of points) {
      const i=fit.index(x,y)
      if (i<0) return null
      if (Math.max(data[i],data[i+1],data[i+2])<=white*0.4) shaded++
      total++
    }
  }
  if (shaded>total*0.3) return null
  const gain = 255/white
  // Estimate the palette under the same global reduction in luminance as the paper.
  const swatches = await sharp(Buffer.from(palette.flat()),{raw:{width:5,height:1,channels:3}})
    .modulate({brightness:white/255}).raw().toBuffer()
  const colours = palette.map((_,i)=>Array.from(swatches.subarray(i*3,i*3+3),v=>v*gain))
  function pigment([x,y]) {
    const i = fit.index(x,y)
    if (i<0) return 0
    return classify(data[i]*gain,data[i+1]*gain,data[i+2]*gain,colours)
  }
  const spill = paper.filter(p=>pigment(p)!==0).length / paper.length
  if (spill>0.3) return null
  let filled=0, correct=0, authorised=0, patchy=0
  const details = regions.map(({id,expected,points})=>{
    const counts = new Map()
    for (const point of points) {
      const p = pigment(point)
      if (p) counts.set(p,(counts.get(p)||0)+1)
    }
    const n = points.length
    const coverage = [...counts.values()].reduce((a,b)=>a+b,0)/n
    if (coverage<0.03) return {id,coverage:0,pigment:0}
    filled += coverage
    correct += (counts.get(expected)||0)/n
    authorised += coverage-(counts.get(-1)||0)/n
    if (coverage<0.9) patchy++
    return {id,coverage:Math.round(100*coverage),pigment:[...counts].sort((a,b)=>b[1]-a[1])[0][0]}
  })
  const completeness = Math.round(100*filled/regions.length)
  const fraction = value => completeness ? Math.round(100*value/filled) : 0
  const craftsmanship = !completeness ? 0 : spill>0.04 ? 25 : patchy>4 ? 50 : spill>0.01 ? 75 : 100
  return {angle:fit.angle, regions:details,
    scores:{completeness,mapping:fraction(correct),palette:fraction(authorised),craftsmanship}}
}
