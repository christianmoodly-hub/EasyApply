export type CareerDomain =
  | 'stem'
  | 'health'
  | 'business'
  | 'education'
  | 'creative'
  | 'trades'
  | 'agriculture'
  | 'law_security'
  | 'services'
  | 'digital'

export type QuestionOption = {
  id: string
  label: string
  description?: string
  weights: Partial<Record<CareerDomain, number>>
}

export type Question = {
  id: string
  prompt: string
  helpText?: string
  options: QuestionOption[]
}

export type QuestionnaireDefinition = {
  id: 'careerChoice' | 'jobFit'
  title: string
  subtitle: string
  questions: Question[]
}

export function emptyDomainScores(): Record<CareerDomain, number> {
  return {
    stem: 0,
    health: 0,
    business: 0,
    education: 0,
    creative: 0,
    trades: 0,
    agriculture: 0,
    law_security: 0,
    services: 0,
    digital: 0,
  }
}
