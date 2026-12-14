import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useCart } from '../../Home/cart/CartContext'
import { applyChoice } from '../applyChoice'
import { loadOptionsCatalogue, loadProgrammesByIds, loadProgrammesForCareer } from '../catalogue/load'
import type { Bursary, Career, Institution, Programme } from '../catalogue/types'
import { TOWNS } from '../geo'
import { isClosed, matchProgramme, todayISO, groupCareers, type CareerGroup } from '../match'
import { bursariesFor, comparePlaced, distanceSentence, inRange, offeringView, placeCampus, provinceForOrigin } from '../options'
import { isUnder18, nextPath, saveProfile } from '../profile'
import { explainField } from '../questionnaires/scoring'
import { careerChoice, jobFit } from '../questionnaires/questions'
import { combineScores, scoreAnswers } from '../questionnaires/scoring'
import { ErrorNote, JourneyButton } from '../ui'
import { useLearner } from '../useLearner'

const STATUS_LABEL = {
  meets: 'You meet the published minimum',
  close: 'Close',
  short: 'Not yet',
  unchecked: 'Not yet checked',
} as const

export function OptionsScreen() {
  const learner = useLearner()
  const { openForm } = useCart()
  const navigate = useNavigate()
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [careers, setCareers] = useState<Career[]>([])
  const [bursaries, setBursaries] = useState<Bursary[]>([])
  const [courses, setCourses] = useState<Record<string, Programme[]>>({})
  const [savedCourses, setSavedCourses] = useState<Programme[]>([])
  const [openCareer, setOpenCareer] = useState<string | null>(null)
  const [range, setRange] = useState(100)
  const [showClosed, setShowClosed] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadOptionsCatalogue()
      .then((data) => {
        setInstitutions(data.institutions)
        setCareers(data.careers)
        setBursaries(data.bursaries)
      })
      .catch(() => setMessage('The options list could not be loaded.'))
  }, [])

  const shortlist = learner.profile?.shortlist ?? []
  useEffect(() => {
    const missing = shortlist.filter((id) => !savedCourses.some((item) => item.id === id) && !Object.values(courses).some((list) => list.some((item) => item.id === id)))
    if (missing.length === 0) return
    loadProgrammesByIds(missing).then((rows) => setSavedCourses((current) => [...current, ...rows])).catch(() => undefined)
  }, [shortlist, courses, savedCourses])

  if (!learner.ready) return <p>Loading your progress…</p>
  if (learner.error) return <ErrorNote>{learner.error}</ErrorNote>
  const profile = learner.profile
  const user = learner.user
  if (!user || !profile?.marks) return <Navigate to={nextPath(profile)} replace />
  if (isUnder18(profile.dateOfBirth) && !profile.consent?.guardian) return <Navigate to="/journey/consent" replace />
  const marks = profile.marks
  const uid = user.uid
  const origin = profile.location ?? null
  const province = provinceForOrigin(origin)
  const scores = profile.questionnaire?.answers
    ? combineScores([scoreAnswers(careerChoice, profile.questionnaire.answers), scoreAnswers(jobFit, profile.questionnaire.answers)])
    : null
  const groups = groupCareers(careers, marks.subjects).map((group) => ({
    ...group,
    careers: scores
      ? [...group.careers].sort((a, b) => (scores[b.field] ?? 0) - (scores[a.field] ?? 0))
      : group.careers,
  }))
  const known = [...savedCourses, ...Object.values(courses).flat()]
  const uniqueKnown = [...new Map(known.map((item) => [item.id, item])).values()]
  const choice = applyChoice(uniqueKnown, institutions, shortlist)
  const nsfas = bursaries.find((item) => item.id === 'nsfas-2027')
  const today = todayISO()

  function locate() {
    if (!navigator.geolocation) {
      setMessage('This browser cannot share a location. Choose a town instead.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        saveProfile(uid, {
          location: { source: 'browser', latitude: position.coords.latitude, longitude: position.coords.longitude },
        }).catch(() => setMessage('That location could not be saved.'))
      },
      () => setMessage('Location was blocked. Choose a town instead.'),
    )
  }

  async function toggleCareer(career: Career) {
    if (openCareer === career.id) {
      setOpenCareer(null)
      return
    }
    setOpenCareer(career.id)
    if (courses[career.id]) return
    try {
      const rows = await loadProgrammesForCareer(career.id)
      setCourses((current) => ({ ...current, [career.id]: rows }))
    } catch {
      setMessage('Courses for that career could not be loaded.')
    }
  }

  async function toggleSave(id: string) {
    const next = new Set(shortlist)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    await saveProfile(uid, { shortlist: [...next] })
  }

  function applyForMe() {
    openForm(choice.packageId, undefined, { detail: choice.detail })
    navigate('/')
  }

  const near = institutions
    .flatMap((institution) => institution.campuses.map((campus) => ({ institution, campus, placed: placeCampus(campus, institution, origin) })))
    .filter((item) => inRange(item.placed, range, Boolean(origin)))
    .sort((a, b) => comparePlaced(a.placed, b.placed))

  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Your options</h1>
      <p className="mt-4">These groups use your marks and the published minimums. Meeting a minimum does not reserve a place.</p>
      {nsfas && !nsfas.open && (
        <div className="mt-4 rounded-[var(--radius-block)] bg-amber p-4 text-navy">
          <p className="font-bold">NSFAS 2027 is closed.</p>
          <p className="mt-2 text-sm">If you already applied, track it on myNSFAS. If you did not, the next step is a later funding year, or a bursary that is still open.</p>
          <a className="mt-2 inline-flex min-h-12 items-center font-bold underline" href={nsfas.sourceUrl}>Official NSFAS page</a>
        </div>
      )}
      <JourneyButton className="mt-6" onClick={locate}>Use this phone’s location</JourneyButton>
      <label className="mt-4 block text-sm font-bold">Or choose a town
        <select
          className="mt-2 min-h-12 w-full bg-paper px-3 text-navy"
          value={origin?.town ?? ''}
          onChange={(event) => {
            const town = TOWNS.find((item) => item.name === event.target.value)
            if (!town) return
            saveProfile(uid, { location: { source: 'town', latitude: town.latitude, longitude: town.longitude, town: town.name } })
          }}
        >
          <option value="">Select a town</option>
          {TOWNS.map((town) => <option key={town.name}>{town.name}</option>)}
        </select>
      </label>
      <label className="mt-4 block text-sm font-bold">Show campuses within
        <select className="mt-2 min-h-12 w-full bg-paper px-3 text-navy" value={range} onChange={(event) => setRange(Number(event.target.value))}>
          <option value={50}>50 km</option>
          <option value={100}>100 km</option>
          <option value={200}>200 km</option>
          <option value={20000}>Anywhere</option>
        </select>
      </label>
      <ErrorNote>{message}</ErrorNote>
      {careers.length === 0 && <p className="mt-4">No careers are loaded yet. Import the catalogue, then come back.</p>}
      {groups.map((group) => (
        <CareerGroupSection
          key={group.id}
          group={group}
          openCareer={openCareer}
          courses={courses}
          institutions={institutions}
          bursaries={bursaries}
          origin={origin}
          province={province}
          range={range}
          showClosed={showClosed}
          setShowClosed={setShowClosed}
          shortlist={new Set(shortlist)}
          scores={scores}
          today={today}
          onToggleCareer={toggleCareer}
          onToggleSave={toggleSave}
          marks={marks.subjects}
        />
      ))}
      <section className="mt-10">
        <h2 className="text-2xl font-bold">Near you</h2>
        <p className="mt-2 text-sm">Every public campus in this range is listed. Course lists for a campus are not all checked yet. A campus is named under a career only when a course page has been linked.</p>
        <ul className="mt-4 space-y-3">
          {near.map(({ institution, campus, placed }) => (
            <li key={`${institution.id}-${campus.id}`} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
              <h3 className="font-bold">{institution.name}</h3>
              <p className="text-sm">{campus.name}{campus.town ? `, ${campus.town}` : ''}{campus.province ? ` · ${campus.province}` : ''}</p>
              <p className="mt-2 text-sm">{distanceSentence(placed, origin)}</p>
              <a className="mt-2 inline-flex min-h-12 items-center underline" href={institution.applicationUrl}>Official page</a>
            </li>
          ))}
        </ul>
        {near.length === 0 && <p className="mt-4">No campus in the sheet is inside this range. Try a wider range, or choose Anywhere.</p>}
      </section>
      {choice.count > 0 && (
        <>
          <JourneyButton className="mt-8" onClick={applyForMe}>Let ApplyReady apply for me</JourneyButton>
          <p className="mt-3 text-sm">This adds the R20 or R80 service to your cart. It is not the university or college fee, and it does not guarantee a place.</p>
        </>
      )}
      <Link to="/journey/about" className="mt-6 inline-flex min-h-12 items-center font-bold text-amber underline">Tell us what you enjoy</Link>
    </>
  )
}

function CareerGroupSection({
  group,
  openCareer,
  courses,
  institutions,
  bursaries,
  origin,
  province,
  range,
  showClosed,
  setShowClosed,
  shortlist,
  scores,
  today,
  onToggleCareer,
  onToggleSave,
  marks,
}: {
  group: CareerGroup
  openCareer: string | null
  courses: Record<string, Programme[]>
  institutions: Institution[]
  bursaries: Bursary[]
  origin: { latitude: number; longitude: number; town?: string } | null
  province: string | null
  range: number
  showClosed: boolean
  setShowClosed: (value: boolean) => void
  shortlist: Set<string>
  scores: ReturnType<typeof combineScores> | null
  today: string
  onToggleCareer: (career: Career) => void
  onToggleSave: (id: string) => void
  marks: { code: string; percent: number }[]
}) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl font-bold">{group.title}</h2>
      <p className="mt-2">{group.summary}</p>
      {group.gaps.map((gap) => <p key={gap} className="mt-2 text-sm">{gap}</p>)}
      {group.nextSteps.map((step) => <p key={step} className="mt-2 text-sm text-amber">{step}</p>)}
      <ul className="mt-4 space-y-3">
        {group.careers.map((career) => {
          const open = openCareer === career.id
          const why = scores ? explainField(career.field, scores) : ''
          const rows = (courses[career.id] ?? [])
            .map((programme) => offeringView(programme, institutions, origin))
            .filter((item) => inRange(item.placed, range, Boolean(origin)))
            .sort((a, b) => comparePlaced(a.placed, b.placed))
          const funding = bursariesFor(bursaries, { field: career.field, province, showClosed })
          return (
            <li key={career.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
              <button type="button" className="min-h-12 w-full text-left" onClick={() => onToggleCareer(career)}>
                <span className="block text-lg font-bold">{career.name}</span>
                <span className="mt-1 block text-sm">{career.summary}</span>
                {why && <span className="mt-2 block text-sm">{why}</span>}
              </button>
              {open && (
                <div className="mt-4">
                  {!courses[career.id] && <p>Loading courses…</p>}
                  {courses[career.id] && rows.length === 0 && <p className="text-sm">No linked course is inside this range. Widen the range, or check Near you for campuses whose courses are not linked yet.</p>}
                  <ul className="space-y-3">
                    {rows.map(({ programme, institution, campus, placed }) => (
                      <CourseRow
                        key={programme.id}
                        programme={programme}
                        marks={marks}
                        institutionName={institution?.name ?? ''}
                        campusLabel={[campus?.name, campus?.town].filter(Boolean).join(', ')}
                        placedText={distanceSentence(placed, origin)}
                        closed={isClosed(programme.closingDate ?? institution?.closingDate ?? null, today)}
                        lateNote={institution?.lateApplicationNote ?? ''}
                        saved={shortlist.has(programme.id)}
                        onSave={() => onToggleSave(programme.id)}
                      />
                    ))}
                  </ul>
                  <h3 className="mt-4 font-bold">Bursaries for this field</h3>
                  <label className="mt-2 flex min-h-12 items-center gap-3 text-sm">
                    <input type="checkbox" className="h-5 w-5" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />
                    Show closed funding
                  </label>
                  <ul className="mt-2 space-y-3">
                    {funding.map((item) => (
                      <li key={item.id}>
                        <p className="font-bold">{item.title}</p>
                        <p className="text-sm">{item.sponsor} · {item.open ? 'Open' : 'Closed'}{item.closingDate ? ` · closes ${item.closingDate}` : ''}{item.provinces.length > 0 ? ` · ${item.provinces.join(', ')}` : ' · National'}</p>
                        {item.facts.map((fact) => <p key={fact} className="mt-1 text-sm">{fact}</p>)}
                        <a className="inline-flex min-h-12 items-center underline" href={item.applicationUrl}>Source</a>
                      </li>
                    ))}
                  </ul>
                  {funding.length === 0 && <p className="mt-2 text-sm">No open funding for this field is in the sheet yet.</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function CourseRow({
  programme,
  marks,
  institutionName,
  campusLabel,
  placedText,
  closed,
  lateNote,
  saved,
  onSave,
}: {
  programme: Programme
  marks: { code: string; percent: number }[]
  institutionName: string
  campusLabel: string
  placedText: string
  closed: boolean
  lateNote: string
  saved: boolean
  onSave: () => void
}) {
  const result = matchProgramme(programme, marks)
  return (
    <li className="rounded-[var(--radius-block)] bg-navy p-4">
      <h3 className="font-bold">{programme.name}</h3>
      <p className="text-sm">{institutionName}{campusLabel ? ` · ${campusLabel}` : ''}</p>
      <p className="mt-2 text-sm">{placedText}</p>
      <p className="mt-2 text-sm font-bold">{STATUS_LABEL[result.status]}</p>
      <p className="mt-2 text-sm">{result.summary}</p>
      {result.gaps.map((gap) => <p key={gap} className="mt-2 text-sm">{gap}</p>)}
      {closed && <p className="mt-2 text-sm font-bold">Closed. {lateNote}</p>}
      <a className="mt-2 inline-flex min-h-12 items-center underline" href={programme.sourceUrl}>Official page</a>
      <button type="button" className="mt-2 block min-h-12 font-bold text-amber" onClick={onSave}>{saved ? 'Saved' : 'Save this course'}</button>
    </li>
  )
}
