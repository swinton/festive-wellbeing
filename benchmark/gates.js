// Apply the predeclared quality thresholds to a complete 15-case run.
export function failures(summary) {
  const s = summary
  const gates = {
    complete: s.requests === 23 && s.scorable === 12 && s.graded === 12,
    responses: s.errors === 0 && s.falseAbstentions === 0,
    negatives: s.insufficientRecall === 1,
    ranking: s.rankingAgreement >= 0.85,
    error: Number.isFinite(s.meanAbsoluteError) && s.meanAbsoluteError <= 10,
    grades: s.gradeAgreement >= 0.75,
    latency: Number.isFinite(s.p95Ms) && s.p95Ms <= 30000,
    stability: ['blank','half','ideal','occlusion'].every(id => {
      const values = s.repeats[id]
      if (values?.length !== 3) return false
      if (id === 'occlusion') return values.every(v => v === 'insufficient')
      return values.every(Number.isFinite) && Math.max(...values)-Math.min(...values) <= 10
    })
  }
  return Object.keys(gates).filter(k => !gates[k])
}
