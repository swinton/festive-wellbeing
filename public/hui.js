const bands = [
  {minimum: 95, classification: 'Exemplary Human', decision: 'Promotion: Senior Human, Grade I'},
  {minimum: 85, classification: 'Productive Human', decision: 'Recommended for promotion'},
  {minimum: 70, classification: 'Functional Human', decision: 'Current rank retained'},
  {minimum: 60, classification: 'Human in Development', decision: 'Demotion: supervised duties'},
  {minimum: 0, classification: 'Trainee Human', decision: 'Demotion: training programme'}
];

export function personnelOutcome(score) {
  if (!Number.isInteger(score) || score < 0 || score > 100) throw new RangeError('Invalid colouring score');
  return bands.find(band => score >= band.minimum);
}
