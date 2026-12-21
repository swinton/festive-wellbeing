import test from 'node:test'
import assert from 'node:assert/strict'
import { summarise } from './metrics.js'
import { infer, model } from '../src/inference.js'
import { schema } from '../src/rubric.js'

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
  const candidate = Buffer.from('synthetic')
  const reply = {evidence:'insufficient',scores:null,observations:['Unclear.']}
  let done = true
  t.mock.method(globalThis,'fetch',async (_, request) => {
    const body = JSON.parse(request.body)
    assert.equal(body.model,model)
    assert.deepEqual(body.format,schema)
    const images = body.messages[1].images
    assert.match(images[0],/^iVBOR/)
    assert.equal(images[1],candidate.toString('base64'))
    return Response.json({done,message:{content:JSON.stringify(reply)}})
  })
  assert.deepEqual(await infer(candidate),reply)
  done = false
  await assert.rejects(infer(candidate),SyntaxError)
})
