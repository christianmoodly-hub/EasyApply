/** Compact NSC subject catalogue for statement matching. Codes match journey/subjects.ts. */
const OFFICIAL = [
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

function language(name, code, role) {
  const level =
    role === 'home' ? 'Home Language' : role === 'first-additional' ? 'First Additional Language' : 'Second Additional Language'
  return { code, name: `${name} ${level}` }
}

const NAMED = [
  ['19321024', 'Mathematical Literacy'],
  ['19331054', 'Mathematics'],
  ['16341024', 'Life Orientation'],
  ['10351024', 'Agricultural Management Practices'],
  ['10351054', 'Agricultural Sciences'],
  ['10351084', 'Agricultural Technology'],
  ['11351024', 'Dance Studies'],
  ['11351054', 'Design'],
  ['11351084', 'Dramatic Arts'],
  ['11351114', 'Music'],
  ['11351144', 'Visual Arts'],
  ['12351024', 'Accounting'],
  ['12351054', 'Business Studies'],
  ['12351084', 'Economics'],
  ['15351024', 'Civil Technology'],
  ['15351054', 'Electrical Technology'],
  ['15351084', 'Mechanical Technology'],
  ['15351114', 'Engineering Graphics and Design'],
  ['16351054', 'Geography'],
  ['16351084', 'History'],
  ['16351114', 'Religion Studies'],
  ['19351024', 'Computer Applications Technology'],
  ['19351054', 'Information Technology'],
  ['19351084', 'Life Sciences'],
  ['19351114', 'Physical Sciences'],
  ['20351024', 'Consumer Studies'],
  ['20351054', 'Hospitality Studies'],
  ['20351084', 'Tourism'],
  ['technical-mathematics', 'Technical Mathematics'],
  ['technical-sciences', 'Technical Sciences'],
  ['sasl-home', 'South African Sign Language Home Language'],
]

const SUBJECTS = [
  ...OFFICIAL.flatMap(([name, home, first, second]) => [
    language(name, home, 'home'),
    language(name, first, 'first-additional'),
    language(name, second, 'second-additional'),
  ]),
  ...NAMED.map(([code, name]) => ({ code, name })),
]

/** Extra search labels → preferred subject code (or codes to try in order). */
const ALIASES = [
  { label: 'mathematical literacy', codes: ['19321024'] },
  { label: 'maths literacy', codes: ['19321024'] },
  { label: 'math literacy', codes: ['19321024'] },
  { label: 'maths lit', codes: ['19321024'] },
  { label: 'mathematics', codes: ['19331054'] },
  { label: 'maths', codes: ['19331054'] },
  { label: 'technical mathematics', codes: ['technical-mathematics'] },
  { label: 'tech maths', codes: ['technical-mathematics'] },
  { label: 'physical sciences', codes: ['19351114'] },
  { label: 'physical science', codes: ['19351114'] },
  { label: 'phys science', codes: ['19351114'] },
  { label: 'technical sciences', codes: ['technical-sciences'] },
  { label: 'life sciences', codes: ['19351084'] },
  { label: 'life science', codes: ['19351084'] },
  { label: 'life orientation', codes: ['16341024'] },
  { label: 'lo', codes: ['16341024'] },
  { label: 'business studies', codes: ['12351054'] },
  { label: 'computer applications technology', codes: ['19351024'] },
  { label: 'cat', codes: ['19351024'] },
  { label: 'information technology', codes: ['19351054'] },
  { label: 'engineering graphics and design', codes: ['15351114'] },
  { label: 'egd', codes: ['15351114'] },
  { label: 'consumer studies', codes: ['20351024'] },
  { label: 'hospitality studies', codes: ['20351054'] },
  { label: 'agricultural sciences', codes: ['10351054'] },
  { label: 'english home language', codes: ['13301084'] },
  { label: 'english first additional language', codes: ['13311114'] },
  { label: 'english fal', codes: ['13311114'] },
  { label: 'english hl', codes: ['13301084'] },
  { label: 'afrikaans home language', codes: ['13301024'] },
  { label: 'afrikaans first additional language', codes: ['13311054'] },
  { label: 'afrikaans fal', codes: ['13311054'] },
  { label: 'afrikaans hl', codes: ['13301024'] },
]

function byCode(code) {
  return SUBJECTS.find((item) => item.code === code)
}

/** Candidates sorted longest label first so "Mathematical Literacy" beats "Mathematics". */
function matchCandidates() {
  const fromNames = SUBJECTS.map((subject) => ({
    label: subject.name.toLowerCase(),
    codes: [subject.code],
  }))
  return [...fromNames, ...ALIASES].sort((a, b) => b.label.length - a.label.length)
}

module.exports = { SUBJECTS, byCode, matchCandidates }
