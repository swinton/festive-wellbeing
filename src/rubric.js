import Ajv from 'ajv'

export const rubric = `Compare the second image to the first, a tree with 18 equally weighted regions.
1 Green #288347, 2 Yellow Green #A6CC38, 3 Yellow #FFD438, 4 Red #D83B3B, 5 Brown #8B522F.
Allow natural shade and lighting differences and ignore tiny wax gaps, outlines and printed digits.
If the tree is absent, obscured or too unclear to judge reliably, return insufficient with null scores.
A clear blank tree is sufficient with four zeros. Otherwise use whole percentages:
completeness = mean filled percentage across all regions (half a region earns half credit).
mapping = percentage of filled coverage matching its assigned pigment.
palette = percentage of filled coverage using any authorised pigment, even misplaced.
Weight filled coverage by fraction of each region coloured, regardless of region size.
craftsmanship = quality of attempted work only. 100 even and contained, 75 minor slips,
50 repeated streaks or gaps, 25 substantial spills, 0 uncontrolled marks. Interpolate.
Give one to three brief observations about colouring or visibility only, without grades or personal details.`

const weights = { completeness:35, mapping:35, palette:20, craftsmanship:10 }
export const schema = {
  type:'object', additionalProperties:false, required:['evidence','scores','observations'],
  properties:{
    evidence:{type:'string',enum:['sufficient','insufficient']},
    scores:{anyOf:[{type:'null'},{
      type:'object',additionalProperties:false,required:Object.keys(weights),
      properties:Object.fromEntries(Object.keys(weights).map(key =>
        [key,{type:'integer',minimum:0,maximum:100}]))
    }]},
    observations:{type:'array',minItems:1,maxItems:3,items:{type:'string',minLength:1,maxLength:200}}
  }
}
const valid = new Ajv().compile(schema)
const hints = {
  completeness:'A few more strokes will bring the remaining spaces into the festivities.',
  mapping:'The little numbers would welcome a closer acquaintance with their allotted colours.',
  palette:'The five selected colours stand ready to assist you.',
  craftsmanship:'A slightly steadier stroke may yield further contentment.'
}
export function assess(raw) {
  if (!valid(raw) || raw.observations.some(s => !s.trim()) ||
      (raw.evidence === 'insufficient') !== (raw.scores === null)) throw Error('Invalid assessment')
  const s = raw.scores
  if (!s) return {...raw, feedback:'A little more light and the whole tree in view would help us enormously.'}
  if (s.mapping > s.palette || (!s.completeness && Object.values(s).some(Boolean)))
    throw Error('Inconsistent assessment')
  const score = Math.round(Object.keys(weights).reduce((n,k)=>n+s[k]*weights[k],0)/100)
  const grade = 'FDCBA'[Math.max(0,Math.min(4,Math.floor(score/10)-5))]
  const weakest = Object.keys(weights).sort((a,b)=>s[a]-s[b])[0]
  const feedback = score >= 90 ? 'Your happiness is consistent with our projections.' :
    !s.completeness ? 'A pristine beginning. Five optimal colours have been selected on your behalf.' :
    hints[weakest]
  return {...raw,score,grade,feedback}
}
