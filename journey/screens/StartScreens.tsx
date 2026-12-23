import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { ref, uploadBytes } from 'firebase/storage'

import { getFirebase } from '../../Home/lib/firebase'
import { authMessage, readStatement, signInEmail, signInGoogle } from '../auth'
import { isUnder18, marksForStage, nextPath, PRIVACY_VERSION, saveProfile, type Stage } from '../profile'
import { NSC_SUBJECTS, subjectName } from '../subjects'
import { useLearner } from '../useLearner'
import { ErrorNote, fieldClass, JourneyButton } from '../ui'

function Wait({ ready, error }: { ready: boolean; error: string }) {
  if (!ready) return <p>Loading your progress…</p>
  if (error) return <ErrorNote>{error}</ErrorNote>
  return null
}

export function StartScreen() {
  const { user, profile, ready, error } = useLearner()
  const waiting = Wait({ ready, error })
  if (waiting) return waiting
  if (!user) {
    return (
      <>
        <p className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">Free</p>
        <h1 className="mt-3 text-4xl font-bold leading-tight">Finished matric? Start here.</h1>
        <p className="mt-4 text-lg leading-relaxed">
          See what your marks qualify you for, then keep a plan. The guidance is free. Asking ApplyReady to submit an application is a separate fee.
        </p>
        <Link to="/journey/account" className="lift mt-8 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">Create a free account</Link>
      </>
    )
  }
  return <Navigate to={nextPath(profile)} replace />
}

export function AccountScreen() {
  const { user, profile, ready, error } = useLearner()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [create, setCreate] = useState(true)
  const [dob, setDob] = useState(profile?.dateOfBirth ?? '')
  const [agreed, setAgreed] = useState(Boolean(profile?.consent))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const waiting = Wait({ ready, error })
  if (waiting) return waiting

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    setMessage('')
    if (!dob) {
      setMessage('Add your date of birth.')
      return
    }
    if (!agreed) {
      setMessage('Read the privacy notice and agree before we save your date of birth.')
      return
    }
    setBusy(true)
    try {
      if (!user) await (email ? signInEmail(email, password, create) : signInGoogle())
      const { auth } = getFirebase()
      const uid = auth.currentUser?.uid
      if (!uid || auth.currentUser?.isAnonymous) throw new Error('Sign-in did not finish. Try again.')
      await saveProfile(uid, {
        dateOfBirth: dob,
        consent: { privacyNoticeVersion: PRIVACY_VERSION, acceptedAt: new Date().toISOString() },
      })
      navigate(isUnder18(dob) ? '/journey/consent' : '/journey/stage')
    } catch (err) {
      setMessage(authMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h1 className="text-4xl font-bold leading-tight">Your account</h1>
      <p className="mt-4 text-lg">We ask your date of birth so we know if a parent or guardian must agree before marks are saved.</p>
      {!user && (
        <>
          <JourneyButton type="button" className="mt-6" disabled={busy} onClick={() => signInGoogle().catch((err) => setMessage(authMessage(err)))}>
            Continue with Google
          </JourneyButton>
          <label className="mt-6 block text-sm font-bold">Email
            <input className={fieldClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label className="mt-4 block text-sm font-bold">Password
            <input className={fieldClass} type="password" autoComplete={create ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <button type="button" className="mt-3 min-h-12 text-sm font-bold text-amber underline" onClick={() => setCreate((value) => !value)}>
            {create ? 'I already have an account' : 'Create an account instead'}
          </button>
        </>
      )}
      <label className="mt-6 block text-sm font-bold">Date of birth
        <input className={fieldClass} type="date" required value={dob} onChange={(event) => setDob(event.target.value)} />
      </label>
      <div className="mt-6 rounded-[var(--radius-block)] bg-navy-raised p-4 text-sm leading-relaxed">
        <p className="font-bold text-amber">Privacy notice</p>
        <p className="mt-2">We store your sign-in, date of birth, school stage, and subject marks so you can come back. We ask where you are only when you want campuses near you. We do not ask for an ID number.</p>
        <p className="mt-2">Only you can read this in the app. If you pay ApplyReady to submit an application, that order is kept so the work can be done. You can delete your account, marks, files, and orders.</p>
      </div>
      <label className="mt-4 flex min-h-12 items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
        I understand and agree.
      </label>
      <ErrorNote>{message}</ErrorNote>
      <JourneyButton className="mt-6" disabled={busy}>{busy ? 'Saving…' : 'Save and continue'}</JourneyButton>
    </form>
  )
}

export function ConsentScreen() {
  const { user, profile, ready, error } = useLearner()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [relationship, setRelationship] = useState('parent')
  const [agreed, setAgreed] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const waiting = Wait({ ready, error })
  if (waiting) return waiting
  if (!user || !profile?.dateOfBirth) return <Navigate to="/journey/account" replace />
  if (!isUnder18(profile.dateOfBirth)) return <Navigate to={nextPath(profile)} replace />

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!user) return
    if (name.trim().length < 2 || !agreed) {
      setMessage('Add the parent or guardian’s name and their agreement.')
      return
    }
    setBusy(true)
    try {
      await saveProfile(user.uid, {
        consent: {
          privacyNoticeVersion: PRIVACY_VERSION,
          acceptedAt: new Date().toISOString(),
          guardian: { name: name.trim(), relationship, acceptedAt: new Date().toISOString() },
        },
      })
      navigate('/journey/stage')
    } catch {
      setMessage('That could not be saved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h1 className="text-4xl font-bold leading-tight">A parent or guardian needs to agree</h1>
      <p className="mt-4 text-lg">You are under 18. We will not save marks until a parent or guardian agrees.</p>
      <label className="mt-6 block text-sm font-bold">Their name
        <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="mt-4 block text-sm font-bold">They are your
        <select className={fieldClass} value={relationship} onChange={(event) => setRelationship(event.target.value)}>
          <option value="parent">Parent</option>
          <option value="guardian">Guardian</option>
        </select>
      </label>
      <label className="mt-4 flex min-h-12 items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 h-5 w-5" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
        I am this learner’s parent or guardian, and I agree to ApplyReady collecting their marks.
      </label>
      <ErrorNote>{message}</ErrorNote>
      <JourneyButton className="mt-6" disabled={busy}>Save consent</JourneyButton>
    </form>
  )
}

const STAGES: { id: Stage; title: string; detail: string }[] = [
  { id: 'grade11', title: 'Grade 11', detail: 'We will use your final Grade 11 marks and label them as Grade 11.' },
  { id: 'waiting', title: 'Grade 12, waiting for results', detail: 'We will use preliminary results and label them provisional.' },
  { id: 'final', title: 'I have final results', detail: 'We will use your final NSC marks.' },
  { id: 'upgrading', title: 'I am upgrading', detail: 'Enter the marks you have now. They stay provisional until the new result is issued.' },
]

export function StageScreen() {
  const { user, profile, ready, error } = useLearner()
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const waiting = Wait({ ready, error })
  if (waiting) return waiting
  if (!user || !profile?.consent) return <Navigate to="/journey/account" replace />
  if (isUnder18(profile.dateOfBirth) && !profile.consent.guardian) return <Navigate to="/journey/consent" replace />

  async function choose(stage: Stage) {
    if (!user) return
    setMessage('')
    try {
      await saveProfile(user.uid, { stage })
      navigate('/journey/marks')
    } catch {
      setMessage('That could not be saved. Try again.')
    }
  }

  return (
    <>
      <h1 className="text-4xl font-bold leading-tight">Where are you now?</h1>
      <div className="mt-6 space-y-3">
        {STAGES.map((stage) => (
          <button key={stage.id} type="button" onClick={() => choose(stage.id)} className="lift w-full rounded-[var(--radius-block)] bg-navy-raised p-4 text-left hover:bg-amber hover:text-navy">
            <span className="block text-lg font-bold">{stage.title}</span>
            <span className="mt-1 block text-sm">{stage.detail}</span>
          </button>
        ))}
      </div>
      <ErrorNote>{message}</ErrorNote>
    </>
  )
}

export function MarksScreen() {
  const { user, profile, ready, error } = useLearner()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<{ code: string; percent: string }[]>([])
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => {
    if (!profile?.marks || hydrated) return
    setRows(profile.marks.subjects.map((item) => ({ code: item.code, percent: String(item.percent) })))
    setHydrated(true)
  }, [profile, hydrated])
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [reading, setReading] = useState(false)
  const [fromStatement, setFromStatement] = useState(false)
  const waiting = Wait({ ready, error })
  if (waiting) return waiting
  if (!user || !profile?.stage || !profile.consent) return <Navigate to={nextPath(profile)} replace />
  if (isUnder18(profile.dateOfBirth) && !profile.consent.guardian) return <Navigate to="/journey/consent" replace />
  const kind = marksForStage(profile.stage)
  const matches = query.trim().length < 2 ? [] : NSC_SUBJECTS.filter((subject) => subject.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!user || !profile?.stage) return
    const subjects = rows.map((row) => ({ code: row.code, percent: Number(row.percent) }))
    if (subjects.length === 0 || subjects.some((item) => !Number.isInteger(item.percent) || item.percent < 0 || item.percent > 100)) {
      setMessage('Each mark needs a whole number from 0 to 100.')
      return
    }
    setBusy(true)
    try {
      const spec = marksForStage(profile.stage)
      await saveProfile(user.uid, {
        marks: {
          kind: spec.kind,
          provisional: spec.provisional,
          subjects,
          ...(profile.marks?.statementName ? { statementName: profile.marks.statementName } : {}),
          updatedAt: new Date().toISOString(),
        },
      })
      navigate('/journey/pass')
    } catch {
      setMessage('Those marks could not be saved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function onFile(file: File | undefined) {
    if (!file || !user) return
    if (file.size > 10 * 1024 * 1024) {
      setMessage('That file is larger than 10 MB.')
      return
    }
    setReading(true)
    setMessage('Uploading and reading your statement…')
    setFromStatement(false)
    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'statement'
    const path = `users/${user.uid}/statements/${safe}`
    try {
      const { storage } = getFirebase()
      await uploadBytes(ref(storage, path), file)
      await saveProfile(user.uid, {
        marks: {
          ...(profile?.marks ?? { kind: kind.kind, provisional: kind.provisional, subjects: [] }),
          statementName: file.name,
        },
      })
    } catch {
      setReading(false)
      setMessage('The file could not be saved. You can still type your marks.')
      return
    }
    try {
      const draft = await readStatement(path)
      if (draft.subjects.length > 0) {
        setRows(draft.subjects.map((item) => ({ code: item.code, percent: String(item.percent) })))
        setFromStatement(true)
        setHydrated(true)
      }
      setMessage(draft.note || 'Check every subject and mark, then save.')
    } catch (err) {
      const text = err instanceof Error ? err.message : ''
      setMessage(
        text.includes("You've used today's limit")
          ? "You've used today's limit. You can still type your marks."
          : 'We could not read that file. You can still type your marks, then save.',
      )
    } finally {
      setReading(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <h1 className="text-4xl font-bold leading-tight">{kind.label}</h1>
      {kind.provisional && <p className="mt-4 rounded-[var(--radius-block)] bg-amber p-4 font-bold text-navy">These are provisional. They are not a final NSC result.</p>}
      <p className="mt-4 text-lg">Add every subject you wrote, including Life Orientation and your languages. Seven subjects are needed for a pass check.</p>
      <label className="mt-6 block text-sm font-bold">Statement or report
        <input
          className="mt-2 block w-full text-sm"
          type="file"
          accept=".pdf,image/*"
          disabled={reading || busy}
          onChange={(event) => onFile(event.target.files?.[0])}
        />
      </label>
      <p className="mt-2 text-sm">
        Upload a PDF or photo and we will try to fill the subjects for you. Nothing is saved for the pass check until you confirm the marks and tap Save marks.
      </p>
      {fromStatement && (
        <p className="mt-4 rounded-[var(--radius-block)] bg-amber p-4 font-bold text-navy">
          Draft from your statement. Check each mark before you save.
        </p>
      )}
      <label className="mt-6 block text-sm font-bold">Find a subject
        <input className={fieldClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Start typing, such as Mathematics" />
      </label>
      <ul className="mt-2">
        {matches.map((subject) => (
          <li key={subject.code}>
            <button
              type="button"
              className="min-h-12 w-full text-left text-sm font-bold text-amber"
              onClick={() => {
                setRows((current) => (current.some((row) => row.code === subject.code) ? current : [...current, { code: subject.code, percent: '' }]))
                setQuery('')
              }}
            >
              {subject.name}
            </button>
          </li>
        ))}
      </ul>
      <ul className="mt-4 space-y-3">
        {rows.map((row) => (
          <li key={row.code} className="rounded-[var(--radius-block)] bg-navy-raised p-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-bold">{subjectName(row.code)}</span>
              <button type="button" className="min-h-12 text-sm text-amber" onClick={() => setRows((current) => current.filter((item) => item.code !== row.code))}>Remove</button>
            </div>
            <input className={fieldClass} inputMode="numeric" value={row.percent} onChange={(event) => setRows((current) => current.map((item) => (item.code === row.code ? { ...item, percent: event.target.value } : item)))} placeholder="%" />
          </li>
        ))}
      </ul>
      <ErrorNote>{message}</ErrorNote>
      <JourneyButton className="mt-6" disabled={busy || reading}>
        {reading ? 'Reading statement…' : busy ? 'Saving…' : 'Save marks'}
      </JourneyButton>
    </form>
  )
}

