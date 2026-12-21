const mean = values => values.length ? values.reduce((a,b) => a+b, 0) / values.length : null

export function summarise(rows) {
  const first = rows.filter(r => r.attempt === 1)
  const expected = first.filter(r => r.expected.evidence === 'sufficient')
  const negative = first.filter(r => r.expected.evidence === 'insufficient')
  const scored = expected.filter(r => r.actual?.evidence === 'sufficient')
  const pairs = []
  for (const a of scored) for (const b of scored) {
    if (a.expected.score > b.expected.score) pairs.push(Number(a.actual.score > b.actual.score))
  }
  const latency = rows.map(r => r.ms).sort((a,b) => a-b)
  return {
    requests: rows.length, errors: rows.filter(r => !r.actual).length,
    scorable: expected.length, graded: scored.length, comparablePairs: pairs.length,
    rankingAgreement: mean(pairs),
    meanAbsoluteError: mean(scored.map(r => Math.abs(r.actual.score - r.expected.score))),
    gradeAgreement: mean(expected.map(r => Number(r.actual?.grade === r.expected.grade))),
    insufficientRecall: mean(negative.map(r => Number(r.actual?.evidence === 'insufficient'))),
    falseAbstentions: expected.filter(r => r.actual?.evidence === 'insufficient').length,
    p95Ms: latency[Math.ceil(latency.length * .95) - 1],
    repeats: Object.fromEntries(first.flatMap(({id}) => {
      const attempts = rows.filter(r => r.id === id)
      return attempts.length > 1 ? [[id, attempts.map(r => r.actual?.score ?? r.actual?.evidence ?? 'error')]] : []
    }))
  }
}
