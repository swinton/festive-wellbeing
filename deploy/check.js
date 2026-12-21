import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { assess } from '../src/rubric.js'

const origin = new URL(process.argv[2])
if (origin.protocol !== 'https:' && origin.hostname !== '127.0.0.1') throw Error('Use HTTPS')
async function request(path, options={}) {
  const response = await fetch(new URL(path,origin),{redirect:'error',signal:AbortSignal.timeout(135000),...options})
  assert.equal(response.status,200)
  const data = await response.json()
  assert.equal(data.mode,'ollama')
  return data
}
await request('/health')
for (const id of ['ideal','crayons','blank']) {
  const body = new FormData()
  const image = await readFile(new URL('../benchmark/fixtures/'+id+'.png',import.meta.url))
  body.append('image',new Blob([image],{type:'image/png'}),'tree.png')
  const start = performance.now()
  const {mode,...result} = await request('/verify',{method:'POST',body})
  const {evidence,scores,observations} = result
  assert.deepEqual(result,assess({evidence,scores,observations}))
  console.log(id,Math.round(performance.now()-start),'ms',evidence,result.grade)
  assert.equal(evidence,id==='crayons'?'insufficient':'sufficient')
  if (scores) assert.equal(result.grade,id==='ideal'?'A':'F')
  await new Promise(resolve=>setTimeout(resolve,500))
}
