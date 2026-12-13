import React, { useEffect, useId, useState } from 'react'

import { useCart } from '../cart/CartContext'
import type { CartFile } from '../cart/types'
import { getPackage, MAX_UPLOAD_BYTES } from '../data/packages'

const fieldClass =
  'mt-2 w-full rounded-[var(--radius-block)] border border-line bg-paper px-3 py-3 text-base text-navy outline-none focus:border-amber'

function fileAllowed(file: File, accept: string) {
  const tokens = accept.split(',').map((token) => token.trim().toLowerCase())
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token)
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1))
    return type === token
  })
}

export function PackageFormModal() {
  const { form, lines, closeForm, upsertLine } = useCart()
  const titleId = useId()
  const existing = form?.lineId ? lines.find((line) => line.lineId === form.lineId) : undefined
  const pkg = form ? getPackage(form.packageId) : null

  const [name, setName] = useState('')
  const [detail, setDetail] = useState('')
  const [files, setFiles] = useState<Record<string, File | undefined>>({})
  const [cvDetails, setCvDetails] = useState<Record<string, string>>({})
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!form) return
    const line = form.lineId ? lines.find((item) => item.lineId === form.lineId) : undefined
    setName(line?.applicantName ?? form.prefill?.applicantName ?? '')
    setDetail(line?.detail ?? form.prefill?.detail ?? '')
    setCvDetails(line?.cvDetails ?? {})
    setStep(0)
    const next: Record<string, File | undefined> = {}
    line?.files.forEach((file) => {
      next[file.uploadId] = file.file
    })
    setFiles(next)
    setError('')
    // Prefill only when the popup opens, not on every cart change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form])

  useEffect(() => {
    if (!form) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeForm()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [form, closeForm])

  if (!form || !pkg) return null
  const isCv = pkg.group === 'cv'
  const steps = ['Details', 'Experience', 'Education', 'Skills', 'Summary']
  const setCvField = (key: string, value: string) => setCvDetails((current) => ({ ...current, [key]: value }))

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!pkg) return
    if (isCv && step < steps.length - 1) {
      if (step === 0) {
        if ((cvDetails.firstName ?? '').trim().length < 1 || (cvDetails.surname ?? '').trim().length < 1) {
          setError('Enter your first name and surname.')
          return
        }
        if (!(cvDetails.email ?? '').trim()) {
          setError('Enter your email address.')
          return
        }
      }
      setError('')
      setStep((current) => current + 1)
      return
    }
    const applicantName = name.trim()
    const detailText = detail.trim()
    if (applicantName.length < 2) {
      setError('Enter your full name.')
      return
    }
    if (pkg.detailRequired && detailText.length < 2) {
      setError(`Add the ${pkg.detailLabel.toLowerCase()}.`)
      return
    }

    const chosen: CartFile[] = []
    for (const upload of pkg.uploads) {
      const file = files[upload.id]
      if (!file) {
        if (upload.required) {
          setError(`Upload your ${upload.label.toLowerCase()}.`)
          return
        }
        continue
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(`${file.name} is larger than 10 MB.`)
        return
      }
      if (!fileAllowed(file, upload.accept)) {
        setError(`${file.name} is not an accepted file type.`)
        return
      }
      chosen.push({ uploadId: upload.id, label: upload.label, file })
    }

    upsertLine({
      lineId: existing?.lineId ?? crypto.randomUUID(),
      packageId: pkg.id,
      applicantName: isCv ? `${cvDetails.firstName ?? ''} ${cvDetails.surname ?? ''}`.trim() : applicantName,
      detail: detailText,
      cvDetails: isCv ? cvDetails : undefined,
      files: chosen,
      storedFiles: [],
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/80 p-4 sm:items-center" onMouseDown={closeForm}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={onSubmit}
        onMouseDown={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[var(--radius-block)] bg-paper p-5 text-navy sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber-dark">Add to cart</p>
            <h2 id={titleId} className="mt-2 text-3xl font-bold leading-tight tracking-tight">
              {pkg.name}
            </h2>
            <p className="mt-1 text-lg font-bold">{pkg.priceLabel}</p>
          </div>
          <button type="button" onClick={closeForm} className="min-h-12 px-2 text-base font-bold text-navy">
            Close
          </button>
        </div>

        {isCv && <div className="mt-6" aria-label="CV information steps">
          <p className="text-sm font-bold text-navy/65">Step {step + 1} of {steps.length}</p>
          <div className="mt-2 flex gap-2" aria-hidden="true">{steps.map((label, index) => <span key={label} className={`h-1.5 flex-1 rounded-full ${index <= step ? 'bg-amber-dark' : 'bg-line'}`} />)}</div>
          <h3 className="mt-5 text-xl font-bold">{step === 0 ? 'Let’s start with contact details' : steps[step]}</h3>
          {step === 0 && <p className="mt-1 text-sm text-navy/70">Share as much as you can so we can draft an accurate CV.</p>}
        </div>}

        {(!isCv || step === 0) && (isCv ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold">First name<input className={fieldClass} value={cvDetails.firstName ?? ''} onChange={(e) => setCvField('firstName', e.target.value)} autoComplete="given-name" required /></label>
          <label className="block text-sm font-bold">Surname<input className={fieldClass} value={cvDetails.surname ?? ''} onChange={(e) => setCvField('surname', e.target.value)} autoComplete="family-name" required /></label>
          <label className="block text-sm font-bold">Town/city<input className={fieldClass} value={cvDetails.location ?? ''} onChange={(e) => setCvField('location', e.target.value)} autoComplete="address-level2" /></label>
          <label className="block text-sm font-bold">County / province<input className={fieldClass} value={cvDetails.county ?? ''} onChange={(e) => setCvField('county', e.target.value)} autoComplete="address-level1" /></label>
          <label className="block text-sm font-bold">Postcode<input className={fieldClass} value={cvDetails.postcode ?? ''} onChange={(e) => setCvField('postcode', e.target.value)} autoComplete="postal-code" /></label>
          <label className="block text-sm font-bold">Email *<input className={fieldClass} type="email" value={cvDetails.email ?? ''} onChange={(e) => setCvField('email', e.target.value)} autoComplete="email" required /></label>
          <label className="block text-sm font-bold">Phone<input className={fieldClass} type="tel" value={cvDetails.phone ?? ''} onChange={(e) => setCvField('phone', e.target.value)} autoComplete="tel" /></label>
          <label className="block text-sm font-bold">Driving licence <span className="font-medium text-navy/60">Optional</span><input className={fieldClass} value={cvDetails.licence ?? ''} onChange={(e) => setCvField('licence', e.target.value)} /></label>
          <label className="block text-sm font-bold">Nationality <span className="font-medium text-navy/60">Optional</span><input className={fieldClass} value={cvDetails.nationality ?? ''} onChange={(e) => setCvField('nationality', e.target.value)} /></label>
          <label className="block text-sm font-bold sm:col-span-2">Address <span className="font-medium text-navy/60">Optional</span><input className={fieldClass} value={cvDetails.address ?? ''} onChange={(e) => setCvField('address', e.target.value)} autoComplete="street-address" /></label>
          <label className="block text-sm font-bold sm:col-span-2">Website <span className="font-medium text-navy/60">Optional</span><input className={fieldClass} type="url" value={cvDetails.website ?? ''} onChange={(e) => setCvField('website', e.target.value)} /></label>
        </div> : <label className="mt-6 block text-sm font-bold">
          Full name
          <input className={fieldClass} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required />
        </label>)}

        {isCv && step > 0 && step < 4 && <label className="mt-4 block text-sm font-bold">
          {steps[step]}
          <textarea className={`${fieldClass} min-h-44 resize-y`} value={cvDetails[steps[step].toLowerCase()] ?? ''} onChange={(event) => setCvField(steps[step].toLowerCase(), event.target.value)} placeholder={step === 1 ? 'Include job titles, employers, dates, responsibilities and achievements.' : step === 2 ? 'Include schools, qualifications, subjects and dates.' : 'Add your strengths, tools, languages or other relevant skills.'} />
        </label>}

        {(!isCv || step === 4) && <label className="mt-4 block text-sm font-bold">
          {isCv ? 'Professional summary' : pkg.detailLabel}
          {!pkg.detailRequired && <span className="ml-2 font-medium text-navy/60">Optional</span>}
          <textarea className={`${fieldClass} min-h-28 resize-y`} value={isCv ? cvDetails.summary ?? '' : detail} onChange={(event) => isCv ? setCvField('summary', event.target.value) : setDetail(event.target.value)} placeholder={isCv ? 'What are your career goals, strongest qualities and key achievements?' : pkg.detailPlaceholder} required={!isCv && pkg.detailRequired} />
        </label>}

        {isCv && <label className="mt-4 block text-sm font-bold">{pkg.detailLabel}<span className="ml-2 font-medium text-navy/60">Optional</span><textarea className={`${fieldClass} min-h-24 resize-y`} value={detail} onChange={(event) => setDetail(event.target.value)} placeholder={pkg.detailPlaceholder} /></label>}

        {(!isCv || step === 4) && pkg.uploads.map((upload) => {
          const selected = files[upload.id]
          const remembered = existing?.storedFiles.find((file) => file.uploadId === upload.id)
          return (
            <label key={upload.id} className="mt-4 block text-sm font-bold">
              {upload.label}
              {!upload.required && <span className="ml-2 font-medium text-navy/60">Optional</span>}
              <input
                className={`${fieldClass} file:mr-3 file:border-0 file:bg-transparent file:font-bold file:text-navy`}
                type="file"
                accept={upload.accept}
                required={upload.required && !selected}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  setFiles((current) => ({ ...current, [upload.id]: file }))
                }}
              />
              <span className="mt-1 block text-sm font-medium text-navy/70">
                {selected ? selected.name : remembered ? `Choose ${remembered.name} again after refreshing.` : 'PDF or Word. 10 MB max.'}
                {upload.id === 'documents' && !selected ? ' Images are fine too.' : ''}
              </span>
            </label>
          )
        })}

        {error && <p className="mt-4 text-base font-bold text-navy">{error}</p>}

        <div className="mt-6 flex gap-3">
          {isCv && step > 0 && <button type="button" onClick={() => { setError(''); setStep((current) => current - 1) }} className="min-h-14 flex-1 border border-line px-4 text-lg font-bold">Back</button>}
          <button type="submit" className="lift lift-on-amber min-h-14 flex-1 bg-navy px-6 text-lg font-bold text-offwhite hover:bg-navy-raised">
            {isCv && step < 4 ? 'Next' : existing ? 'Save details' : 'Add to cart'}
          </button>
        </div>
      </form>
    </div>
  )
}
