import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { measure } from '../src/measure.js'
import manifest from '../benchmark/fixtures/manifest.json' with {type:'json'}

for (const {id,scores} of manifest) {
  test('aligned scan measurement: '+id, async ()=>{
    const data = await readFile(new URL('../benchmark/fixtures/'+id+'.png',import.meta.url))
    for (const input of [data,await web(data)]) {
      const estimate = await measure(input)
      if (!scores) {assert.equal(estimate,null); continue}
      assert.equal(estimate.regions.length,18)
      for (const [key,target] of Object.entries(scores)) {
        const actual = estimate.scores[key]
        assert.ok(Math.abs(actual-target)<=5,key+' '+actual+' vs '+target)
      }
    }
  })
}

import sharp from 'sharp'
const web = buffer => sharp(buffer).resize(1024,1024,{fit:'inside',withoutEnlargement:true})
  .flatten({background:'white'}).jpeg({quality:90}).toBuffer()

for (const padding of [{top:90,bottom:180,left:100,right:75},{top:12,bottom:20,left:230,right:8}]) {
  test('blurred JPEG with uneven margins '+JSON.stringify(padding), async ()=>{
    const data = await readFile(new URL('../benchmark/fixtures/ideal.png',import.meta.url))
    const padded = await sharp(data).extend({...padding,background:'#e9e3da'}).blur(1.2).jpeg().toBuffer()
    const estimate = await measure(await web(padded))
    assert.ok(estimate)
    for (const value of Object.values(estimate.scores)) assert.ok(value>=95, JSON.stringify(estimate.scores))
  })
}

const card = name => readFile(new URL('../benchmark/holdout/'+name+'.png',import.meta.url))

test('full card registers as well as its tight crop despite lettering and borders',async ()=>{
  const full=await card('08-exemplary')
  const cropped=await sharp(full).extract({left:195,top:336,width:570,height:565}).png().toBuffer()
  const original=await measure(await web(full))
  const tight=await measure(await web(cropped))
  assert.ok(original && tight)
  assert.deepEqual(original.scores,tight.scores)
  for (const score of Object.values(original.scores)) assert.ok(score>=95)
})

test('rotated card distinguishes placement from pigment choice',async ()=>{
  const {scores}=await measure(await web(await card('05-swapped-greens')))
  assert.ok(scores.palette>90 && scores.mapping<65)
})

test('occlusion, detached body without star and solid masks cannot register',async ()=>{
  assert.equal(await measure(await web(await card('09-obscured-evidence'))),null)
  const ideal=await card('08-exemplary')
  for (const [top,height,background] of [[330,130,'white'],[460,320,'black'],[830,60,'white']]) {
    const masked=await sharp(ideal).composite([{input:{create:{width:570,height,channels:3,background}},
      left:195,top}]).png().toBuffer()
    assert.equal((await measure(await web(masked)))?.scores??null,null)
  }
})
