/**
 * NSC subjects from the National Senior Certificate qualification policy annexures.
 * Grade 12 subject numbers are the ones printed in that policy.
 * Source: https://www.education.gov.za/Portals/0/Documents/Policies/NSCQual.pdf
 * Technical subjects and South African Sign Language are named as offered on current
 * DBE and university admission tables. Their numeric codes are not in that annexure,
 * so they use a stable id instead of an invented number.
 */

export type LanguageRole = 'home' | 'first-additional' | 'second-additional' | 'none'

export type NscSubject = {
  code: string
  name: string
  credits: 0 | 10 | 20
  languageRole: LanguageRole
  officialLanguage: boolean
}

const OFFICIAL: [string, string, string, string][] = [
  ['Afrikaans', '13301024', '13311054', '13351694'],
  ['English', '13301084', '13311114', '13351724'],
  ['IsiNdebele', '13301144', '13311174', '13351754'],
  ['IsiXhosa', '13301204', '13311234', '13351784'],
  ['IsiZulu', '13301264', '13311294', '13351814'],
  ['Sepedi', '13301324', '13311354', '13351844'],
  ['Sesotho', '13301384', '13311414', '13351874'],
  ['Setswana', '13301444', '13311474', '13351904'],
  ['SiSwati', '13301504', '13311534', '13351934'],
  ['Tshivenda', '13301574', '13311604', '13351964'],
  ['Xitsonga', '13301634', '13311664', '13351994'],
]

function language(name: string, code: string, role: LanguageRole, official: boolean): NscSubject {
  const level =
    role === 'home' ? 'Home Language' : role === 'first-additional' ? 'First Additional Language' : 'Second Additional Language'
  return { code, name: `${name} ${level}`, credits: 20, languageRole: role, officialLanguage: official }
}

const OTHER_LANGUAGES: NscSubject[] = [
  language('German', '13352084', 'home', false),
  language('German', '13352114', 'second-additional', false),
  language('Gujarati', '13352144', 'home', false),
  language('Gujarati', '13352174', 'first-additional', false),
  language('Gujarati', '13352204', 'second-additional', false),
  language('Hindi', '13352264', 'home', false),
  language('Hindi', '13352294', 'first-additional', false),
  language('Hindi', '13352324', 'second-additional', false),
  language('Portuguese', '13352414', 'home', false),
  language('Portuguese', '13352444', 'first-additional', false),
  language('Portuguese', '13352474', 'second-additional', false),
  language('Tamil', '13352534', 'home', false),
  language('Tamil', '13352564', 'first-additional', false),
  language('Tamil', '13352594', 'second-additional', false),
  language('Telegu', '13352624', 'home', false),
  language('Telegu', '13352654', 'first-additional', false),
  language('Telegu', '13352684', 'second-additional', false),
  language('Urdu', '13352714', 'home', false),
  language('Urdu', '13352744', 'first-additional', false),
  language('Urdu', '13352774', 'second-additional', false),
  language('Arabic', '13352024', 'second-additional', false),
  language('French', '13352054', 'second-additional', false),
  language('Hebrew', '13352234', 'second-additional', false),
  language('Italian', '13352354', 'second-additional', false),
  language('Latin', '13352384', 'second-additional', false),
  language('Spanish', '13352504', 'second-additional', false),
  language('Modern Greek', '13361024', 'second-additional', false),
  { code: '13372804', name: 'French First Additional Language (Abitur)', credits: 20, languageRole: 'first-additional', officialLanguage: false },
  { code: '13372834', name: 'German Mother Tongue (Abitur)', credits: 20, languageRole: 'home', officialLanguage: false },
]

const NAMED: [string, string, 0 | 10 | 20][] = [
  ['19321024', 'Mathematical Literacy', 20],
  ['19331054', 'Mathematics', 20],
  ['19331204', 'Mathematics (Third Paper)', 0],
  ['16341024', 'Life Orientation', 10],
  ['10351024', 'Agricultural Management Practices', 20],
  ['10351054', 'Agricultural Sciences', 20],
  ['10351084', 'Agricultural Technology', 20],
  ['11351024', 'Dance Studies', 20],
  ['11351054', 'Design', 20],
  ['11351084', 'Dramatic Arts', 20],
  ['11351114', 'Music', 20],
  ['11351144', 'Visual Arts', 20],
  ['12351024', 'Accounting', 20],
  ['12351054', 'Business Studies', 20],
  ['12351084', 'Economics', 20],
  ['15351024', 'Civil Technology', 20],
  ['15351054', 'Electrical Technology', 20],
  ['15351084', 'Mechanical Technology', 20],
  ['15351114', 'Engineering Graphics and Design', 20],
  ['16351054', 'Geography', 20],
  ['16351084', 'History', 20],
  ['16351114', 'Religion Studies', 20],
  ['19351024', 'Computer Applications Technology', 20],
  ['19351054', 'Information Technology', 20],
  ['19351084', 'Life Sciences', 20],
  ['19351114', 'Physical Sciences', 20],
  ['20351024', 'Consumer Studies', 20],
  ['20351054', 'Hospitality Studies', 20],
  ['20351084', 'Tourism', 20],
  ['10361024', 'Equine Studies', 20],
  ['12361024', 'Maritime Economics', 20],
  ['15361024', 'Nautical Science', 20],
  ['16351144', 'Sport and Exercise Science', 20],
  ['technical-mathematics', 'Technical Mathematics', 20],
  ['technical-sciences', 'Technical Sciences', 20],
  ['sasl-home', 'South African Sign Language Home Language', 20],
]

export const NSC_SUBJECTS: NscSubject[] = [
  ...OFFICIAL.flatMap(([name, home, first, second]) => [
    language(name, home, 'home', true),
    language(name, first, 'first-additional', true),
    language(name, second, 'second-additional', true),
  ]),
  {
    code: 'sasl-home',
    name: 'South African Sign Language Home Language',
    credits: 20,
    languageRole: 'home',
    officialLanguage: true,
  },
  ...OTHER_LANGUAGES,
  ...NAMED.filter(([code]) => code !== 'sasl-home').map(([code, name, credits]) => ({
    code,
    name,
    credits,
    languageRole: 'none' as const,
    officialLanguage: false,
  })),
]

const BY_CODE = new Map(NSC_SUBJECTS.map((subject) => [subject.code, subject]))

export function getSubject(code: string) {
  return BY_CODE.get(code)
}

export function subjectName(code: string) {
  return BY_CODE.get(code)?.name ?? code
}

/** Names a prospectus uses, mapped to the subject codes they cover. */
export function codesForName(label: string): string[] {
  const key = label.trim().toLowerCase().replace(/\s+/g, ' ')
  const aliases: Record<string, string[]> = {
    english: ['13301084', '13311114'],
    mathematics: ['19331054'],
    maths: ['19331054'],
    'mathematical literacy': ['19321024'],
    'maths lit': ['19321024'],
    'technical mathematics': ['technical-mathematics'],
    'tech maths': ['technical-mathematics'],
    'physical sciences': ['19351114'],
    'physical science': ['19351114'],
    'technical sciences': ['technical-sciences'],
    'technical science': ['technical-sciences'],
    accounting: ['12351024'],
    'life sciences': ['19351084'],
    'life science': ['19351084'],
    'agricultural sciences': ['10351054'],
    'agricultural technology': ['10351084'],
    'consumer studies': ['20351024'],
    'hospitality studies': ['20351054'],
    tourism: ['20351084'],
    'information technology': ['19351054'],
    'engineering graphics and design': ['15351114'],
    'engineering graphics': ['15351114'],
    'civil technology': ['15351024'],
    'electrical technology': ['15351054'],
    'mechanical technology': ['15351084'],
    'home language': OFFICIAL.map(([, home]) => home).concat(['sasl-home']),
    'first additional language': OFFICIAL.map(([, , first]) => first),
    'additional language': OFFICIAL.flatMap(([, home, first]) => [home, first]),
  }
  if (aliases[key]) return aliases[key]
  const exact = NSC_SUBJECTS.filter((subject) => subject.name.toLowerCase() === key)
  return exact.map((subject) => subject.code)
}
