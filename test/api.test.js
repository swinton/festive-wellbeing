import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { createApp } from '../src/app.js'
import { assess } from '../src/rubric.js'

const ideal=readFileSync('benchmark/fixtures/ideal.png')
async function setup(t,options){
  const server=createApp(options).listen(0,'127.0.0.1')
  await new Promise(resolve=>server.once('listening',resolve))
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port
  return async (image=ideal,count=1)=>{
    const body=new FormData()
    for(let i=0;i<count;i++) body.append('image',new Blob([image],{type:'image/png'}),'tree')
    return fetch(base+'/verify',{method:'POST',body})
  }
}
test('all fixture targets conform',()=>{
  const cases=JSON.parse(readFileSync('benchmark/fixtures/manifest.json'))
  assert.equal(cases.length,15)
  for(const {evidence,scores} of cases) assess({evidence,scores,observations:['Test']})
})
test('fixed example and throttling',async t=>{
  const send=await setup(t,{requests:1})
  const data=await (await send()).json()
  assert.equal(data.mode,'mock')
  assert.equal(data.grade,'B')
  assert.equal((await send()).status,429)
})
test('upload constraints',async t=>{
  const send=await setup(t)
  assert.equal((await send(ideal,0)).status,400)
  assert.equal((await send(ideal,2)).status,400)
  assert.equal((await send('bad')).status,422)
  assert.equal((await send(await sharp(ideal).resize(50).png().toBuffer())).status,422)
  assert.equal((await send(Buffer.alloc(8388609))).status,413)
})
test('resized evidence, abstention, malformed and unavailable',async t=>{
  let n=0
  const send=await setup(t,{mode:'ollama',predict:async image=>{
    const info=await sharp(image).metadata()
    assert.equal(info.format,'jpeg')
    assert.ok(info.width<=1024)
    if(++n===1) return {evidence:'insufficient',scores:null,observations:['Unclear']}
    if(n===2) return {}
    throw TypeError()
  }})
  const result=await (await send(await sharp(ideal).resize(1600).png().toBuffer())).json()
  assert.equal(result.evidence,'insufficient')
  assert.ok(!('grade' in result))
  assert.equal((await send()).status,502)
  assert.equal((await send()).status,503)
})
test('single flight and timeout',async t=>{
  const started=Promise.withResolvers()
  const send=await setup(t,{timeout:250,predict:(_,signal)=>new Promise((resolve,reject)=>{
    started.resolve()
    signal.onabort=()=>reject(signal.reason)
  })})
  const first=send()
  await started.promise
  assert.equal((await send()).status,503)
  assert.equal((await first).status,504)
})
