import test from 'node:test'
import assert from 'node:assert/strict'
import { assess } from '../src/rubric.js'

const sample = (n, craftsmanship=n) => ({evidence:'sufficient',observations:['Tree visible'],
  scores:{completeness:n,mapping:n,palette:n,craftsmanship}})
test('grade boundaries, blank and half up',()=>{
  for(const [i,n] of [0,59,60,70,80,90,100].entries())
    assert.equal(assess(sample(n)).grade,'FFDCBAA'[i])
  assert.equal(assess(sample(89,94)).score,90)
  assert.equal(assess(sample(89,93)).grade,'B')
  assert.equal(assess({...sample(100),scores:{completeness:50,mapping:0,palette:100,craftsmanship:100}}).score,48)
})
test('unclear evidence never graded',()=>{
  assert.ok(!('grade' in assess({...sample(0),evidence:'insufficient',scores:null})))
})
test('reject malformed or contradictory output',()=>{
  for(const raw of [null,sample(-1),sample(101),sample(0,90),sample(1.2),
    {...sample(50),grade:'A'}, {...sample(50),scores:null},{...sample(0),observations:[]}])
    assert.throws(()=>assess(raw))
})
