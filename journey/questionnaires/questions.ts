import type { CareerDomain, QuestionOption, QuestionnaireDefinition } from './domains'

function scale(base: Partial<Record<CareerDomain, number>>): QuestionOption[] {
  const steps = [
    ['strongly_dislike', 'Strongly dislike', 0],
    ['dislike', 'Dislike', 0.25],
    ['neutral', 'Not sure', 0.5],
    ['like', 'Like', 0.75],
    ['strongly_like', 'Strongly like', 1],
  ] as const
  return steps.map(([id, label, multiplier]) => ({
    id,
    label,
    weights:
      multiplier === 0
        ? {}
        : Object.fromEntries(Object.entries(base).map(([domain, weight]) => [domain, Number(((weight ?? 0) * multiplier).toFixed(2))])),
  }))
}

/** English interest questions ported from the reference career-choice questionnaire. */
export const careerChoice: QuestionnaireDefinition = {
  id: 'careerChoice',
  title: 'What interests you?',
  subtitle: 'Rate each activity. This re-orders courses you qualify for. It does not hide any.',
  questions: [
    {
      id: 'riasec_trades',
      prompt: 'How much would you enjoy assembling, fixing, or installing things?',
      options: scale({ trades: 2, stem: 1.5, agriculture: 0.5 }),
    },
    {
      id: 'riasec_stem',
      prompt: 'How much would you enjoy solving technical problems or running experiments?',
      options: scale({ stem: 2.5, digital: 1, trades: 0.5 }),
    },
    {
      id: 'riasec_digital',
      prompt: 'How much would you enjoy building software, websites, or digital systems?',
      options: scale({ digital: 2.5, stem: 1, business: 0.5 }),
    },
    {
      id: 'riasec_health',
      prompt: 'How much would you enjoy caring for people’s health or recovery?',
      options: scale({ health: 2.5, services: 1, education: 0.5 }),
    },
    {
      id: 'riasec_education',
      prompt: 'How much would you enjoy teaching or helping others learn?',
      options: scale({ education: 2.5, services: 1, health: 0.5 }),
    },
    {
      id: 'riasec_business',
      prompt: 'How much would you enjoy leading a team, managing money, or growing a business?',
      options: scale({ business: 2.5, services: 1, law_security: 0.5 }),
    },
    {
      id: 'riasec_creative',
      prompt: 'How much would you enjoy designing, performing, or making visual art?',
      options: scale({ creative: 2.5, digital: 1, services: 0.5 }),
    },
    {
      id: 'riasec_agriculture',
      prompt: 'How much would you enjoy working with plants, animals, or food production?',
      options: scale({ agriculture: 2.5, trades: 1, stem: 0.5 }),
    },
    {
      id: 'riasec_law',
      prompt: 'How much would you enjoy protecting people or working with rules and justice?',
      options: scale({ law_security: 2.5, services: 1, business: 0.5 }),
    },
    {
      id: 'riasec_services',
      prompt: 'How much would you enjoy helping customers or hospitality work?',
      options: scale({ services: 2.5, business: 1, education: 0.5 }),
    },
  ],
}

/** English work-style questions ported from the reference job-fit questionnaire. */
export const jobFit: QuestionnaireDefinition = {
  id: 'jobFit',
  title: 'Where do you like to work?',
  subtitle: 'A few questions about people, tasks, and indoors or outdoors.',
  questions: [
    {
      id: 'environment',
      prompt: 'Which place would you be most comfortable in every day?',
      options: [
        { id: 'outdoors', label: 'Outdoors or on a site', description: 'Movement, fresh air, and work that changes with the weather.', weights: { agriculture: 3, trades: 2, stem: 1 } },
        { id: 'workshop', label: 'Workshop or plant', description: 'Machinery, making, and fixing.', weights: { trades: 3, stem: 2, digital: 1 } },
        { id: 'office', label: 'Office or a desk', description: 'Computers, numbers, and a steadier day.', weights: { digital: 3, business: 2, stem: 1 } },
        { id: 'community', label: 'Clinic, class, or community desk', description: 'Time with people who need help.', weights: { health: 3, education: 2, services: 2 } },
      ],
    },
    {
      id: 'physical',
      prompt: 'How much physical work feels comfortable?',
      options: [
        { id: 'low', label: 'Mostly sitting', weights: { digital: 2, business: 2, education: 1 } },
        { id: 'moderate', label: 'Walking or standing', weights: { services: 2, health: 1, trades: 1, education: 1 } },
        { id: 'high', label: 'Lifting or strenuous work', weights: { trades: 3, agriculture: 2, law_security: 1 } },
      ],
    },
    {
      id: 'interaction',
      prompt: 'How much time with people do you want?',
      options: [
        { id: 'high_people', label: 'Mostly with people', weights: { health: 2, education: 3, services: 2, business: 1 } },
        { id: 'mixed', label: 'A mix of solo work and people', weights: { business: 1, digital: 1, stem: 1, creative: 1 } },
        { id: 'low_people', label: 'Mostly on my own tasks', weights: { stem: 2, digital: 2, trades: 2, agriculture: 1 } },
      ],
    },
    {
      id: 'structure',
      prompt: 'Which way of working fits you?',
      options: [
        { id: 'rules', label: 'Clear rules and standards', weights: { law_security: 3, business: 1, health: 1, education: 1 } },
        { id: 'creative_freedom', label: 'Room to invent', weights: { creative: 3, digital: 1, education: 1 } },
        { id: 'targets', label: 'Targets and deadlines', weights: { business: 2, digital: 1, services: 2, stem: 1 } },
        { id: 'craft_quality', label: 'Craft and practical quality', weights: { trades: 3, agriculture: 1, creative: 1, stem: 1 } },
      ],
    },
    {
      id: 'schedule',
      prompt: 'What kind of day do you prefer?',
      options: [
        { id: 'office_hours', label: 'Mostly daytime hours', weights: { business: 2, education: 2, digital: 1, stem: 1 } },
        { id: 'shifts', label: 'Shifts are fine', weights: { health: 3, law_security: 2, services: 2 } },
        { id: 'project_bursts', label: 'Busy projects, then a quieter gap', weights: { creative: 2, digital: 2, stem: 1, business: 1 } },
        { id: 'seasonal', label: 'Seasonal or outdoor seasons', weights: { agriculture: 3, trades: 1, services: 1 } },
      ],
    },
  ],
}

export const ABOUT_QUESTIONS = [...careerChoice.questions, ...jobFit.questions]
