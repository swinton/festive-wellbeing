import test from 'node:test'
import assert from 'node:assert/strict'
import { summarise } from './metrics.js'
import { infer, model } from '../src/inference.js'
import { readFile } from 'node:fs/promises'

test('accuracy uses first attempts and keeps abstentions visible', () => {
  const low = {evidence:'sufficient',score:30,grade:'F'}
  const high = {evidence:'sufficient',score:90,grade:'A'}
  const declined = {evidence:'insufficient'}
  const rows = [[low,low],[high,low],[declined,declined],[high,declined]]
    .map(([expected,actual],id) => ({id,attempt:1,expected,actual,ms:10}))
  rows.push({...rows[1],attempt:2,ms:100,actual:high})
  assert.deepEqual(summarise(rows), {
    requests:5, errors:0, scorable:3, graded:2, comparablePairs:1, rankingAgreement:0,
    meanAbsoluteError:30, gradeAgreement:1/3, insufficientRecall:1, falseAbstentions:1,
    p95Ms:100, repeats:{1:[30,90]}
  })
})

test('Ollama sends reference then evidence and rejects truncated output', async t => {
  const candidate = await readFile(new URL('./fixtures/crayons.png',import.meta.url))
  const reply = {evidence:'insufficient',scores:null,observations:['Please photograph the tree straight on, with a narrow, even margin around it.']}
  let done = true
  t.mock.method(globalThis,'fetch',async (_, request) => {
    const body = JSON.parse(request.body)
    assert.equal(body.model,model)
    assert.equal(body.format.properties.subject.type,'string')
    const images = body.messages[1].images
    assert.match(images[0],/^iVBOR/)
    assert.equal(images[1],candidate.toString('base64'))
    return Response.json({done,message:{content:JSON.stringify({subject:'other',observation:'Unclear.'})}})
  })
  assert.deepEqual(await infer(candidate),reply)
  done = false
  await assert.rejects(infer(candidate),SyntaxError)
})

import { failures } from './gates.js'
test('release checks reject unstable evidence and incomplete runs', () => {
  const repeats = {blank:[0,0,0],half:[83,83,83],ideal:[100,100,100],
    occlusion:Array(3).fill('insufficient')}
  const good = {requests:23,scorable:12,graded:12,errors:0,falseAbstentions:0,
    insufficientRecall:1,rankingAgreement:.85,meanAbsoluteError:10,gradeAgreement:.75,p95Ms:30000,repeats}
  assert.deepEqual(failures(good),[])
  assert.deepEqual(failures({...good,requests:22,p95Ms:30001,repeats:{...repeats,blank:[0,11,0]}}),
    ['complete','latency','stability'])
})

test('unregistered whole trees receive a separate scoring request under the same deadline',async t=>{
  const candidate = await readFile(new URL('./fixtures/crayons.png',import.meta.url))
  const signal = AbortSignal.timeout(5000)
  const scores = {completeness:86,mapping:90,palette:95,craftsmanship:77}
  const replies = [{subject:'whole numbered tree',observation:'Tree visible.'},scores]
  t.mock.method(globalThis,'fetch',async (_,request)=>{
    assert.equal(request.signal,signal)
    const message={content:JSON.stringify(replies.shift())}
    return Response.json({done:true,message})
  })
  const result=await infer(candidate,signal)
  assert.deepEqual(result.scores,scores)
  assert.equal(replies.length,0)
  assert.ok(!JSON.stringify(result).includes('Tree visible.'))
})
