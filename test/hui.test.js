import test from 'node:test'
import assert from 'node:assert/strict'
import { personnelOutcome } from '../public/hui.js'

for (const [low, high, classification, decision] of [
  [0, 59, 'Trainee Human', 'Demotion: training programme'],
  [60, 69, 'Human in Development', 'Demotion: supervised duties'],
  [70, 84, 'Functional Human', 'Current rank retained'],
  [85, 94, 'Productive Human', 'Recommended for promotion'],
  [95, 100, 'Exemplary Human', 'Promotion: Senior Human, Grade I']
]) {
  test(`HUI ${low}–${high} gives ${classification}`, () => {
    for (let score = low; score <= high; score++) {
      const outcome = personnelOutcome(score)
      assert.equal(outcome.classification, classification)
      assert.equal(outcome.decision, decision)
    }
  })
}

test('missing or invalid scores cannot produce a personnel decision', () => {
  for (const score of [null, undefined, -1, 94.5, 101])
    assert.throws(() => personnelOutcome(score), RangeError)
})
