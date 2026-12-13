import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useCart } from '../../Home/cart/CartContext'
import type { PackageId } from '../../Home/data/packages'
import { deleteMyAccount } from '../auth'
import { loadCatalogue } from '../catalogue/load'
import type { Bursary, Institution, Programme } from '../catalogue/types'
import { distanceKm, formatDistanceKm, TOWNS } from '../geo'
import { isClosed, matchProgramme, type MatchStatus } from '../match'
import { assessPass, NSC_SOURCES } from '../nscPass'
import { explainField } from '../questionnaires/scoring'
import { ABOUT_QUESTIONS, careerChoice, jobFit } from '../questionnaires/questions'
import { combineScores, scoreAnswers } from '../questionnaires/scoring'
import { isUnder18, nextPath, saveProfile, type PlanStatus } from '../profile'
import { useLearner } from '../useLearner'
import { ErrorNote, JourneyButton, QuietButton } from '../ui'

const TODAY = '2026-12-13'

function useReadyRedirect() {
  const learner = useLearner()
  if (!learner.ready) return { ...learner, blocked: <p>Loading your progress…</p> }
  if (learner.error) return { ...learner, blocked: <ErrorNote>{learner.error}</ErrorNote> }
  if (!learner.user || !learner.profile?.marks) return { ...learner, blocked: <Navigate to={nextPath(learner.profile)} replace /> }
  if (isUnder18(learner.profile.dateOfBirth) && !learner.profile.consent?.guardian) {
    return { ...learner, blocked: <Navigate to="/journey/consent" replace /> }
  }
  return { ...learner, blocked: null }
}

export function PassScreen() {
  const { profile, blocked } = useReadyRedirect()
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  if (blocked || !profile?.marks) return blocked
  const report = assessPass(profile.marks.subjects)
  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Your pass level</h1>
      {profile.marks.provisional && (
        <p className="mt-4 rounded-[var(--radius-block)] bg-amber p-4 font-bold text-navy">These marks are provisional. They are not a final NSC result.</p>
      )}
      <p className="mt-4 text-sm">
        Checked on {NSC_SOURCES.verifiedOn}.{' '}
        <a className="underline" href={NSC_SOURCES.pass}>NSC rules</a>
        {' · '}
        <a className="underline" href={NSC_SOURCES.bachelor}>Bachelor amendment</a>
      </p>
      {report.languagesAt30.length > 0 && (
        <p className="mt-4 text-sm">Languages at 30% or more: {report.languagesAt30.join(', ')}. An institution can use one only if it teaches in that language.</p>
      )}
      <ul className="mt-6 space-y-4">
        {report.bands.map((item) => (
          <li key={item.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
            <h2 className="text-xl font-bold">{item.title}</h2>
            <p className="mt-2">{item.summary}</p>
            {item.gaps.map((gap) => <p key={gap} className="mt-2 text-sm">{gap}</p>)}
            {item.nextSteps.map((step) => <p key={step} className="mt-2 text-sm text-amber">{step}</p>)}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm">A condonation of up to 2% in one subject is applied by the exam body, not by this check.</p>
      <Link to="/journey/results" className="lift mt-6 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">See courses</Link>
      <ErrorNote>{message}</ErrorNote>
      {confirm ? (
        <JourneyButton
          className="mt-6 bg-paper text-navy"
          onClick={() => deleteMyAccount().catch(() => setMessage('Your account could not be deleted. Nothing was removed.'))}
        >
          Yes, delete my account, marks, and orders
        </JourneyButton>
      ) : (
        <QuietButton className="mt-6" onClick={() => setConfirm(true)}>Delete my account</QuietButton>
      )}
    </>
  )
}

const GROUP_ORDER: MatchStatus[] = ['meets', 'close', 'short', 'unchecked']
const GROUP_TITLE: Record<MatchStatus, string> = {
  meets: 'You meet the minimum',
  close: 'Close',
  short: 'Not yet',
  unchecked: 'Not yet checked',
}

export function ResultsScreen() {
  const { user, profile, blocked } = useReadyRedirect()
  const [programmes, setProgrammes] = useState<Programme[] | null>(null)
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [message, setMessage] = useState('')
  useEffect(() => {
    loadCatalogue()
      .then((data) => {
        setProgrammes(data.programmes)
        setInstitutions(data.institutions)
      })
      .catch(() => setMessage('The course list could not be loaded.'))
  }, [])
  if (blocked || !profile?.marks || !user) return blocked
  const uid = user.uid
  const scores = profile.questionnaire?.answers
    ? combineScores([scoreAnswers(careerChoice, profile.questionnaire.answers), scoreAnswers(jobFit, profile.questionnaire.answers)])
    : null
  const shortlist = new Set(profile.shortlist ?? [])
  const grouped = new Map<MatchStatus, { programme: Programme; result: ReturnType<typeof matchProgramme> }[]>()
  for (const status of GROUP_ORDER) grouped.set(status, [])
  for (const programme of programmes ?? []) {
    const result = matchProgramme(programme, profile.marks.subjects)
    grouped.get(result.status)?.push({ programme, result })
  }
  if (scores) {
    for (const list of grouped.values()) {
      list.sort((a, b) => (scores[b.programme.field as keyof typeof scores] ?? 0) - (scores[a.programme.field as keyof typeof scores] ?? 0))
    }
  }

  async function toggle(id: string) {
    const next = new Set(shortlist)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    await saveProfile(uid, { shortlist: [...next] })
  }

  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Courses</h1>
      <p className="mt-4">Meeting a minimum does not reserve a place. Many 2027 dates have already closed.</p>
      <ErrorNote>{message}</ErrorNote>
      {programmes && programmes.length === 0 && <p className="mt-4">No courses are loaded yet. Import the catalogue, then come back.</p>}
      {GROUP_ORDER.map((status) => (
        <section key={status} className="mt-8">
          <h2 className="text-2xl font-bold">{GROUP_TITLE[status]}</h2>
          <ul className="mt-3 space-y-3">
            {(grouped.get(status) ?? []).map(({ programme, result }) => {
              const institution = institutions.find((item) => item.id === programme.institutionId)
              const closed = isClosed(programme.closingDate, TODAY)
              const why = scores ? explainField(programme.field, scores) : ''
              return (
                <li key={programme.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
                  <h3 className="text-lg font-bold">{programme.name}</h3>
                  <p className="text-sm">{institution?.name}</p>
                  <p className="mt-2">{result.summary}</p>
                  {result.gaps.map((gap) => <p key={gap} className="mt-2 text-sm">{gap}</p>)}
                  {result.nextSteps.map((step) => <p key={step} className="mt-2 text-sm text-amber">{step}</p>)}
                  {why && <p className="mt-2 text-sm">{why}</p>}
                  {closed && <p className="mt-2 text-sm font-bold">Closed. {institution?.lateApplicationNote}</p>}
                  {programme.extraTests.length > 0 && <p className="mt-2 text-sm">Also required: {programme.extraTests.join(', ')}.</p>}
                  <a className="mt-2 inline-flex min-h-12 items-center underline" href={programme.sourceUrl}>Official page</a>
                  <button type="button" className="mt-2 block min-h-12 font-bold text-amber" onClick={() => toggle(programme.id)}>
                    {shortlist.has(programme.id) ? 'Saved' : 'Save this course'}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <Link to="/journey/about" className="lift mt-8 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">Tell us what you enjoy</Link>
    </>
  )
}

export function AboutScreen() {
  const { user, profile, blocked } = useReadyRedirect()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  if (blocked || !user) return blocked
  const uid = user.uid
  const question = ABOUT_QUESTIONS[step]
  if (!question) return null

  async function choose(optionId: string) {
    const next = { ...answers, [question.id]: optionId }
    setAnswers(next)
    if (step + 1 >= ABOUT_QUESTIONS.length) {
      await saveProfile(uid, { questionnaire: { answers: next, skipped: false } })
      navigate('/journey/shortlist')
      return
    }
    setStep(step + 1)
  }

  return (
    <>
      <p className="text-sm font-bold text-amber">Question {step + 1} of {ABOUT_QUESTIONS.length}</p>
      <h1 className="mt-3 text-3xl font-bold leading-tight">{question.prompt}</h1>
      {question.helpText && <p className="mt-3">{question.helpText}</p>}
      <div className="mt-6 space-y-3">
        {question.options.map((option) => (
          <button key={option.id} type="button" className="lift w-full rounded-[var(--radius-block)] bg-navy-raised p-4 text-left" onClick={() => choose(option.id)}>
            <span className="block font-bold">{option.label}</span>
            {option.description && <span className="mt-1 block text-sm">{option.description}</span>}
          </button>
        ))}
      </div>
      <QuietButton
        className="mt-6"
        onClick={async () => {
          await saveProfile(uid, { questionnaire: { answers, skipped: true } })
          navigate('/journey/results')
        }}
      >
        Skip for now
      </QuietButton>
    </>
  )
}

export function ShortlistScreen() {
  const { user, profile, blocked } = useReadyRedirect()
  const [programmes, setProgrammes] = useState<Programme[]>([])
  useEffect(() => {
    loadCatalogue().then((data) => setProgrammes(data.programmes)).catch(() => undefined)
  }, [])
  if (blocked || !user || !profile) return blocked
  const uid = user.uid
  const shortlist = profile.shortlist ?? []
  const saved = programmes.filter((item) => shortlist.includes(item.id))
  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Your shortlist</h1>
      {saved.length === 0 && <p className="mt-4">No courses saved yet. You can still look at places and funding.</p>}
      <ul className="mt-4 space-y-3">
        {saved.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 rounded-[var(--radius-block)] bg-navy-raised p-4">
            <span className="font-bold">{item.name}</span>
            <button
              type="button"
              className="min-h-12 text-sm text-amber"
              onClick={() => saveProfile(uid, { shortlist: shortlist.filter((id) => id !== item.id) })}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <Link to="/journey/places" className="lift mt-8 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">Where they are offered</Link>
    </>
  )
}

export function PlacesScreen() {
  const { user, profile, blocked } = useReadyRedirect()
  const [institutions, setInstitutions] = useState<Institution[]>([])
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [range, setRange] = useState(100)
  const [message, setMessage] = useState('')
  useEffect(() => {
    loadCatalogue().then((data) => {
      setInstitutions(data.institutions)
      setProgrammes(data.programmes)
    }).catch(() => setMessage('Campuses could not be loaded.'))
  }, [])
  if (blocked || !user || !profile) return blocked
  const uid = user.uid
  const saved = new Set(profile.shortlist ?? [])
  const chosen = programmes.filter((item) => saved.size === 0 || saved.has(item.id))
  const origin = profile.location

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

  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Where to study</h1>
      <p className="mt-4">Distance learning stays on the list wherever you are.</p>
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
      <ul className="mt-6 space-y-3">
        {chosen.map((programme) => {
          const institution = institutions.find((item) => item.id === programme.institutionId)
          const campus = institution?.campuses.find((item) => item.id === programme.campusId)
          const point = campusPoint(campus)
          const distance = institution?.type === 'distance' || !origin || !point ? null : distanceKm(origin, point)
          if (institution?.type !== 'distance' && distance != null && distance > range) return null
          return (
            <li key={programme.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
              <h2 className="font-bold">{programme.name}</h2>
              <p className="text-sm">{institution?.name} · {campus?.name}{campus?.town ? `, ${campus.town}` : ''}</p>
              <p className="mt-2 text-sm">{institution?.type === 'distance' ? 'Distance learning' : origin ? `${formatDistanceKm(distance)} from ${origin.town ?? 'you'}. This uses the town centre when a campus pin is not in the sheet.` : 'Choose a town to see distance.'}</p>
            </li>
          )
        })}
      </ul>
      <Link to="/journey/funding" className="lift mt-8 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">Look at funding</Link>
    </>
  )
}

function campusPoint(campus: Institution['campuses'][number] | undefined) {
  if (campus?.latitude != null && campus.longitude != null) return { latitude: campus.latitude, longitude: campus.longitude }
  const town = TOWNS.find((item) => item.name === campus?.town)
  return town ? { latitude: town.latitude, longitude: town.longitude } : null
}

export function FundingScreen() {
  const { blocked } = useReadyRedirect()
  const [bursaries, setBursaries] = useState<Bursary[] | null>(null)
  const [showClosed, setShowClosed] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    loadCatalogue().then((data) => setBursaries(data.bursaries)).catch(() => setMessage('Funding could not be loaded.'))
  }, [])
  if (blocked) return blocked
  const visible = (bursaries ?? []).filter((item) => showClosed || item.open)
  const nsfas = (bursaries ?? []).find((item) => item.id === 'nsfas-2027')
  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Funding</h1>
      <p className="mt-4">Open bursaries are shown first. Descriptions here are short notes, with a link to the source.</p>
      {nsfas && !nsfas.open && (
        <div className="mt-4 rounded-[var(--radius-block)] bg-amber p-4 text-navy">
          <p className="font-bold">NSFAS 2027 is closed.</p>
          <p className="mt-2 text-sm">If you already applied, track it on myNSFAS. If you did not, the next step is a later funding year, or a bursary that is still open.</p>
          <a className="mt-2 inline-flex min-h-12 items-center font-bold underline" href={nsfas.sourceUrl}>Official NSFAS page</a>
        </div>
      )}
      <label className="mt-4 flex min-h-12 items-center gap-3 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />
        Show closed funding
      </label>
      <ErrorNote>{message}</ErrorNote>
      <ul className="mt-4 space-y-3">
        {visible.map((item) => (
          <li key={item.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
            <h2 className="font-bold">{item.title}</h2>
            <p className="text-sm">{item.sponsor} · {item.open ? 'Open' : 'Closed'}{item.closingDate ? ` · closes ${item.closingDate}` : ''}</p>
            {item.facts.map((fact) => <p key={fact} className="mt-2 text-sm">{fact}</p>)}
            <a className="mt-2 inline-flex min-h-12 items-center underline" href={item.applicationUrl}>Source</a>
          </li>
        ))}
      </ul>
      {bursaries && visible.length === 0 && <p className="mt-4">No open funding is in the sheet yet.</p>}
      <Link to="/journey/plan" className="lift mt-8 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">My plan</Link>
    </>
  )
}

export function PlanScreen() {
  const { user, profile, blocked } = useReadyRedirect()
  const { openForm } = useCart()
  const navigate = useNavigate()
  const [programmes, setProgrammes] = useState<Programme[]>([])
  const [institutions, setInstitutions] = useState<Institution[]>([])
  useEffect(() => {
    loadCatalogue().then((data) => {
      setProgrammes(data.programmes)
      setInstitutions(data.institutions)
    }).catch(() => undefined)
  }, [])
  const saved = useMemo(
    () => programmes.filter((item) => profile?.shortlist?.includes(item.id)),
    [programmes, profile?.shortlist],
  )
  if (blocked || !user || !profile) return blocked
  const uid = user.uid
  const currentPlan = profile.plan

  function status(id: string): PlanStatus {
    return currentPlan?.[id] ?? 'todo'
  }

  async function setStatus(id: string, next: PlanStatus) {
    await saveProfile(uid, { plan: { ...(currentPlan ?? {}), [id]: next } })
  }

  function applyForMe() {
    const lines = saved.slice(0, 5).map((item) => {
      const institution = institutions.find((entry) => entry.id === item.institutionId)
      return `${institution?.name ?? 'Institution'} — ${item.name}`
    })
    const packageId: PackageId = lines.length <= 1 ? 'uni-1' : 'uni-5'
    openForm(packageId, undefined, { detail: lines.join('\n') })
    navigate('/')
  }

  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">My plan</h1>
      <p className="mt-4">Institution fees are separate from ApplyReady’s fee. This screen does not submit an application for you.</p>
      {saved.length === 0 && <p className="mt-4">Save a course first, then its tasks will show here.</p>}
      <ul className="mt-6 space-y-4">
        {saved.map((item) => {
          const institution = institutions.find((entry) => entry.id === item.institutionId)
          const closed = isClosed(item.closingDate ?? institution?.closingDate ?? null, TODAY)
          return (
            <li key={item.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
              <h2 className="text-lg font-bold">{item.name}</h2>
              <p className="text-sm">{institution?.name}</p>
              <p className="mt-2 text-sm">Application fee: {institution?.feeNote || 'Not yet checked.'}</p>
              <p className="mt-2 text-sm">Closing date: {item.closingDate ?? institution?.closingDate ?? 'Not yet checked'}{closed ? ' · Closed' : ''}</p>
              <p className="mt-2 text-sm">Documents: {item.documentsNote}</p>
              {status(item.id) === 'offer' && (
                <p className="mt-2 text-sm">After an offer, ask the institution about registration and accommodation. Those dates are on their site, not decided here.</p>
              )}
              <a className="mt-2 inline-flex min-h-12 items-center underline" href={institution?.applicationUrl ?? item.sourceUrl}>Official application</a>
              <label className="mt-2 block text-sm font-bold">Status
                <select className="mt-2 min-h-12 w-full bg-paper px-3 text-navy" value={status(item.id)} onChange={(event) => setStatus(item.id, event.target.value as PlanStatus)}>
                  <option value="todo">To do</option>
                  <option value="submitted">Submitted</option>
                  <option value="offer">Offer</option>
                  <option value="declined">Declined</option>
                </select>
              </label>
            </li>
          )
        })}
      </ul>
      <section className="mt-6 rounded-[var(--radius-block)] bg-navy-raised p-4">
        <h2 className="font-bold">Funding task</h2>
        <p className="mt-2 text-sm">NSFAS 2027 closed on 31 October 2026. If you applied, track it on myNSFAS. If a saved course is still open, check its own bursary page.</p>
        <a className="mt-2 inline-flex min-h-12 items-center underline" href="https://www.nsfas.org.za/">NSFAS</a>
      </section>
      <JourneyButton className="mt-6" onClick={applyForMe} disabled={saved.length === 0}>Let ApplyReady apply for me</JourneyButton>
      <p className="mt-3 text-sm">This adds the R20 or R80 service to your cart. It is not the university or college fee, and it does not guarantee a place.</p>
    </>
  )
}
