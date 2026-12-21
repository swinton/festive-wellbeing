// A separate synthetic load probe for the web memory limit. Run only against
// the Centre. This adds faint, deterministic paper gaps to the ideal drawing.
import sharp from 'sharp'
import assert from 'node:assert/strict'

const origin = new URL(process.argv[2])
if (origin.protocol !== 'https:' && origin.hostname !== '127.0.0.1') throw Error('Use HTTPS')
const {data,info} = await sharp('benchmark/fixtures/ideal.png')
  .removeAlpha().raw().toBuffer({resolveWithObject:true})
let seed=2026
for (let i=0; i<data.length; i+=3) {
  if (Math.max(...data.subarray(i,i+3))-Math.min(...data.subarray(i,i+3))<40) continue
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  const gap = seed%37===0 ? 0.8 : (seed%14)/100
  for(let j=i;j<i+3;j++) data[j] += Math.floor(gap*(255-data[j]))
}
const image = await sharp(data,{raw:info}).resize(4920).jpeg({quality:86}).toBuffer()
const {width,height} = await sharp(image).metadata()
assert.ok(width*height>23000000 && width*height<=25000000 && image.length<8388608)
const body = new FormData()
body.append('image',new Blob([image],{type:'image/jpeg'}),'paper.jpg')
const start=performance.now()
const response = await fetch(new URL('/verify',origin),{method:'POST',body,
  signal:AbortSignal.timeout(150000),redirect:'error'})
assert.equal(response.status,200)
const result = await response.json()
console.log({width,height,bytes:image.length,ms:Math.round(performance.now()-start),
  grade:result.grade,evidence:result.evidence,scores:result.scores})
assert.equal(result.mode,'ollama')
assert.equal(result.grade,'A')
