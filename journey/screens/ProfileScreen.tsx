import { useEffect, useState, type FormEvent } from 'react'
import { collection, getDocs, query, where } from 'firebase/firestore'
import { Link } from 'react-router-dom'

import { getFirebase } from '../../Home/lib/firebase'
import { deleteMyAccount, signOutAccount } from '../auth'
import { isUnder18, marksForStage, saveProfile, type Stage } from '../profile'
import { useLearner } from '../useLearner'
import { ErrorNote, fieldClass, JourneyButton, JourneyFrame, QuietButton } from '../ui'

const STAGES: { id: Stage; label: string }[] = [
  { id: 'grade11', label: 'Grade 11' },
  { id: 'waiting', label: 'Grade 12, waiting for results' },
  { id: 'final', label: 'Final results' },
  { id: 'upgrading', label: 'Upgrading' },
]

type OrderRow = { id: string; label: string; total: number; status: string; when: string; at: number }

function orderDate(value: unknown) {
  if (value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    const date = (value.toDate as () => Date)()
    return {
      at: date.getTime(),
      when: date.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }),
    }
  }
  return { at: 0, when: '' }
}

export default function ProfileScreen() {
  const { user, profile, ready, error } = useLearner()
  const [name, setName] = useState('')
  const [dob, setDob] = useState('')
  const [stage, setStage] = useState<Stage | ''>('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [orders, setOrders] = useState<OrderRow[] | null>(null)

  useEffect(() => {
    document.title = 'ApplyReady · Profile'
  }, [])

  useEffect(() => {
    if (!profile) return
    setName(profile.displayName ?? '')
    setDob(profile.dateOfBirth ?? '')
    setStage(profile.stage ?? '')
  }, [profile])

  useEffect(() => {
    if (!user) return
    const { db } = getFirebase()
    getDocs(query(collection(db, 'orders'), where('uid', '==', user.uid)))
      .then((snap) => {
        const rows = snap.docs.map((item) => {
          const data = item.data()
          const names = Array.isArray(data.items)
            ? data.items.map((line: { packageName?: string }) => line.packageName).filter(Boolean)
            : []
          const dated = orderDate(data.createdAt)
          return {
            id: item.id,
            label: names.join(', ') || 'Order',
            total: typeof data.total === 'number' ? data.total : 0,
            status: typeof data.status === 'string' ? data.status : 'received',
            ...dated,
          }
        })
        rows.sort((a, b) => b.at - a.at)
        setOrders(rows)
      })
      .catch(() => setOrders([]))
  }, [user])

  async function onSave(event: FormEvent) {
    event.preventDefault()
    if (!user) return
    if (!dob) {
      setMessage('Add your date of birth.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      const patch: Record<string, unknown> = {
        displayName: name.trim(),
        dateOfBirth: dob,
      }
      if (stage) {
        patch.stage = stage
        if (profile?.marks) {
          const spec = marksForStage(stage)
          patch.marks = { ...profile.marks, kind: spec.kind, provisional: spec.provisional }
        }
      }
      await saveProfile(user.uid, patch)
      setMessage(isUnder18(dob) && !profile?.consent?.guardian ? 'Saved. A parent or guardian still needs to agree before marks can be saved.' : 'Saved.')
    } catch {
      setMessage('That could not be saved. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const savedBits = [
    profile?.marks ? `${profile.marks.subjects.length} subject marks` : 'No marks yet',
    profile?.shortlist?.length ? `${profile.shortlist.length} saved courses` : 'No saved courses',
    profile?.location?.town ? `Town: ${profile.location.town}` : profile?.location ? 'Location saved' : 'No town yet',
  ]

  return (
    <JourneyFrame>
      <h1 className="text-4xl font-bold leading-tight">Your profile</h1>
      {!ready && <p className="mt-4">Loading your profile…</p>}
      {error && <ErrorNote>{error}</ErrorNote>}
      {ready && !error && !user && (
        <>
          <p className="mt-4 text-lg">Sign in to see your marks, saved courses, and orders in one place.</p>
          <Link to="/journey/account" className="lift mt-6 flex min-h-12 items-center justify-center bg-amber font-bold text-navy">
            Sign in
          </Link>
        </>
      )}
      {user && (
        <>
          <p className="mt-4 text-sm">Signed in as {user.email || 'your account'}.</p>
          <form onSubmit={onSave} className="mt-6">
            <label className="block text-sm font-bold">
              What should we call you?
              <input className={fieldClass} value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="mt-4 block text-sm font-bold">
              Date of birth
              <input className={fieldClass} type="date" required value={dob} onChange={(event) => setDob(event.target.value)} />
            </label>
            <label className="mt-4 block text-sm font-bold">
              Where you are now
              <select className={fieldClass} value={stage} onChange={(event) => setStage(event.target.value as Stage | '')}>
                <option value="">Not chosen yet</option>
                {STAGES.map((item) => (
                  <option key={item.id} value={item.id}>{item.label}</option>
                ))}
              </select>
            </label>
            <p className="mt-2 text-sm">Changing this updates how your saved marks are labelled. It does not change the percentages.</p>
            {dob && isUnder18(dob) && profile?.consent?.guardian && (
              <p className="mt-3 text-sm">A {profile.consent.guardian.relationship} has agreed to marks being saved.</p>
            )}
            {dob && isUnder18(dob) && !profile?.consent?.guardian && (
              <Link to="/journey/consent" className="mt-3 inline-flex min-h-12 items-center font-bold text-amber underline">
                Add parent or guardian consent
              </Link>
            )}
            <ErrorNote>{message}</ErrorNote>
            <JourneyButton className="mt-6" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</JourneyButton>
          </form>

          <section className="mt-8">
            <h2 className="text-2xl font-bold">Your journey</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {savedBits.map((bit) => <li key={bit}>{bit}</li>)}
            </ul>
            <div className="mt-4 grid gap-3">
              <Link to="/journey/marks" className="min-h-12 font-bold text-amber underline">Edit marks</Link>
              <Link to="/journey/shortlist" className="min-h-12 font-bold text-amber underline">Shortlist</Link>
              <Link to="/journey/plan" className="min-h-12 font-bold text-amber underline">My plan</Link>
              <Link to="/journey/pass" className="min-h-12 font-bold text-amber underline">Pass level</Link>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="text-2xl font-bold">Orders</h2>
            {orders === null && <p className="mt-3 text-sm">Loading orders…</p>}
            {orders?.length === 0 && <p className="mt-3 text-sm">No orders yet. Packages you buy from the shop will show here.</p>}
            <ul className="mt-3 space-y-3">
              {orders?.map((order) => (
                <li key={order.id} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
                  <p className="font-bold">{order.label}</p>
                  <p className="mt-1 text-sm">R{order.total} · {order.status}{order.when ? ` · ${order.when}` : ''}</p>
                </li>
              ))}
            </ul>
          </section>

          <QuietButton className="mt-8" onClick={() => signOutAccount().catch(() => setMessage('Sign out did not finish. Try again.'))}>
            Sign out
          </QuietButton>
          {confirmDelete ? (
            <JourneyButton className="mt-3 bg-paper text-navy" onClick={() => deleteMyAccount().catch(() => setMessage('Your account could not be deleted. Nothing was removed.'))}>
              Yes, delete my account, marks, and orders
            </JourneyButton>
          ) : (
            <QuietButton className="mt-3" onClick={() => setConfirmDelete(true)}>Delete my account</QuietButton>
          )}
        </>
      )}
    </JourneyFrame>
  )
}
