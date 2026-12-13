import { emptyDomainScores, type CareerDomain, type QuestionnaireDefinition } from './domains'

export function scoreAnswers(definition: QuestionnaireDefinition, answers: Record<string, string>) {
  const scores = emptyDomainScores()
  for (const question of definition.questions) {
    const optionId = answers[question.id]
    if (!optionId) continue
    const option = question.options.find((item) => item.id === optionId)
    if (!option) continue
    for (const [domain, weight] of Object.entries(option.weights)) {
      scores[domain as CareerDomain] += weight ?? 0
    }
  }
  return scores
}

export function combineScores(parts: Record<CareerDomain, number>[]) {
  const scores = emptyDomainScores()
  for (const part of parts) {
    for (const domain of Object.keys(scores) as CareerDomain[]) scores[domain] += part[domain]
  }
  return scores
}

export function explainField(field: string, scores: Record<CareerDomain, number>) {
  const weight = scores[field as CareerDomain] ?? 0
  if (weight <= 0) return ''
  const labels: Record<CareerDomain, string> = {
    stem: 'practical and technical problems',
    health: 'caring for people',
    business: 'organising, money, and leading',
    education: 'teaching and helping people learn',
    creative: 'design and making',
    trades: 'hands-on building and fixing',
    agriculture: 'land, food, and outdoor work',
    law_security: 'rules, justice, and safety',
    services: 'helping customers and communities',
    digital: 'software and digital systems',
  }
  const label = labels[field as CareerDomain]
  return label ? `Higher in your list because your answers point to ${label}.` : ''
}
