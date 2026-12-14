import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { Logo, logoSvgMarkup } from './components/Logo'
import { CvIllustration } from './components/CvIllustration'
import { TikTokIcon } from './components/TikTokIcon'
import { useCart } from './cart/CartContext'
import { cvPackages, universityPackages } from './data/packages'

type Props = Partial<typeof args>

export default function Home(props: Props) {
  const { phoneDisplay, showFloatingButton, showLaunchTag } = { ...args, ...props }
  const { count, openCart, openForm } = useCart()
  const [activeCvExample, setActiveCvExample] = useState(0)
  const [cvCarouselPaused, setCvCarouselPaused] = useState(false)

  useEffect(() => {
    if (cvCarouselPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => {
      setActiveCvExample((current) => (current + 1) % cvExamples.length)
    }, 3600)
    return () => window.clearInterval(timer)
  }, [cvCarouselPaused])

  // Logo doubles as the favicon.
  useEffect(() => {
    const href = `data:image/svg+xml,${encodeURIComponent(logoSvgMarkup)}`
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/svg+xml'
    link.href = href
    document.title = 'ApplyReady · CVs, cover letters & university applications'
  }, [])

  return (
    <div className="min-h-full bg-navy font-sans text-offwhite">
      {/* 1. Sticky header */}
      <header className="sticky top-0 z-30 border-b border-navy-raised bg-navy">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3">
          <a href="#top" className="logo-link flex min-h-12 items-center gap-2.5" aria-label="ApplyReady home">
            <Logo className="h-9 w-9 shrink-0" />
            <span className="whitespace-nowrap text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">
              ApplyReady
            </span>
          </a>
          <div className="flex items-center gap-2">
            <Link to="/profile" className="inline-flex min-h-12 items-center text-sm font-bold text-amber underline decoration-2 underline-offset-4">
              Profile
            </Link>
            <button
              type="button"
              onClick={openCart}
              className="lift inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-[var(--radius-block)] bg-amber px-4 text-sm font-bold text-navy hover:bg-amber-dark"
            >
              Cart
              <span className="inline-flex h-6 min-w-6 items-center justify-center bg-navy px-1 text-xs text-amber">{count}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 2. Hero */}
        <section className="bg-navy">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-10 sm:pt-14 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
            <div>
              <p className="rise text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">ApplyReady</p>
              <h1 className="rise mt-5 text-[44px] font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl" style={{ animationDelay: '80ms' }}>
                Sending CVs and hearing nothing?
              </h1>
              <p
                className="rise mt-5 inline-block rounded-[var(--radius-block)] bg-amber px-3 py-1 text-[36px] font-bold leading-[1.1] tracking-tight text-navy sm:text-5xl"
                style={{ animationDelay: '160ms' }}
              >
                We fix that.
              </p>

              <ul className="mt-8 space-y-3 text-lg sm:text-xl">
                {['ATS-friendly CVs', 'Tailored cover letters', 'Ready in 48-72 hours'].map((line, i) => (
                  <li key={line} className="tick-row rise flex items-center gap-3" style={{ animationDelay: `${240 + i * 80}ms` }}>
                    <span aria-hidden className="tick h-2.5 w-2.5 shrink-0 bg-amber" />
                    {line}
                  </li>
                ))}
              </ul>

              <a
                href="#pricing"
                className="lift rise mt-10 block rounded-[var(--radius-block)] bg-amber px-6 py-5 text-navy hover:bg-amber-dark sm:inline-block sm:min-w-[340px]"
                style={{ animationDelay: '480ms' }}
              >
                <span className="block text-4xl font-bold leading-none tracking-tight sm:text-5xl">Choose a package</span>
                <span className="mt-3 block text-base font-bold sm:text-lg">From R25</span>
              </a>

              <a
                href="#pricing"
                className="link-nudge rise mt-4 inline-flex min-h-12 items-center text-base font-medium text-offwhite underline decoration-amber decoration-2 underline-offset-4"
                style={{ animationDelay: '560ms' }}
              >
                See all prices
              </a>
              <Link
                to="/journey"
                className="link-nudge rise mt-2 inline-flex min-h-12 items-center text-base font-bold text-amber underline decoration-2 underline-offset-4"
                style={{ animationDelay: '600ms' }}
              >
                Finished matric? Start here
              </Link>
            </div>

            <div className="float-soft hidden lg:block">
              <CvIllustration shadow="raised" className="mx-auto w-full max-w-[420px]" />
            </div>
          </div>
        </section>

        {/* 3. Why it matters */}
        <section className="bg-amber text-navy">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-[1fr_0.8fr] lg:gap-16 lg:py-24">
            <div>
              <h2 className="text-[40px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
                Your CV deserves a callback.
              </h2>
              <p className="mt-5 max-w-xl text-lg leading-relaxed sm:text-xl">
                Most companies run CVs through screening software (ATS) before a person ever reads them. If the
                layout confuses it, you get filtered out. We build clean, ATS-friendly CVs that make it to a real
                human.
              </p>
              <a
                href="#pricing"
                className="lift lift-on-amber mt-8 inline-flex min-h-14 items-center gap-3 rounded-[var(--radius-block)] bg-navy px-6 text-lg font-bold text-offwhite hover:bg-navy-raised"
              >
                Choose a package
              </a>
            </div>
            <div className="float-soft-slow">
              <CvIllustration shadow="navy" className="mx-auto w-full max-w-[300px] md:max-w-[380px]" />
            </div>
          </div>
        </section>

        {/* 4. CV pricing */}
        <section id="pricing" className="scroll-mt-20 bg-navy">
          <div className="mx-auto max-w-3xl px-5 py-16 lg:py-24">
            {showLaunchTag && (
              <p className="inline-block rounded-[var(--radius-block)] bg-amber px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-navy">
                Launch special prices
              </p>
            )}
            <h2 className="mt-4 text-[44px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Pick your <span className="text-amber">package.</span>
            </h2>

            <ul className="mt-10 space-y-4">
              {cvPackages.map((pkg) => (
                <li
                  key={pkg.id}
                  className={`group card-nudge rounded-[var(--radius-block)] p-5 sm:p-7 ${
                    pkg.featured ? 'bg-amber text-navy' : 'bg-navy-raised text-offwhite'
                  }`}
                >
                  <div className="flex items-center justify-between gap-5">
                    <div className="min-w-0">
                      {pkg.featured && (
                        <p className="mb-2 inline-block bg-navy px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber">
                          Best value
                        </p>
                      )}
                      <h3 className="text-xl font-bold leading-tight sm:text-2xl">{pkg.name}</h3>
                      <p className={`mt-1.5 text-base leading-snug sm:text-lg ${pkg.featured ? 'text-navy' : 'text-offwhite/80'}`}>
                        {pkg.description}
                      </p>
                    </div>
                    <p className="shrink-0 text-5xl font-bold leading-none tracking-tight transition-transform duration-200 ease-out group-hover:scale-105 sm:text-6xl">
                      {pkg.priceLabel}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openForm(pkg.id)}
                    className={`lift mt-5 inline-flex min-h-12 items-center px-5 text-base font-bold ${
                      pkg.featured ? 'lift-on-amber bg-navy text-offwhite hover:bg-navy-raised' : 'bg-amber text-navy hover:bg-amber-dark'
                    }`}
                  >
                    Add
                  </button>
                </li>
              ))}
            </ul>

            <p className="mt-6 text-lg text-offwhite/80">48-72 hr turnaround. 1 round of revisions.</p>

            <button
              type="button"
              onClick={openCart}
              className="lift mt-8 flex min-h-14 w-full items-center justify-center gap-3 rounded-[var(--radius-block)] bg-amber px-6 text-lg font-bold text-navy hover:bg-amber-dark sm:inline-flex sm:w-auto"
            >
              View cart
            </button>
          </div>
        </section>

        {/* 5. Professional CV examples */}
        <section id="cv-examples" className="scroll-mt-20 bg-navy-raised">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <p className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">Get inspired</p>
            <h2 className="mt-4 max-w-3xl text-[40px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
              Browse professional <span className="text-amber">CV examples.</span>
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-offwhite/80 sm:text-xl">
              Explore CV examples for different careers and see how a clear, focused layout can present your experience.
            </p>

            <div className="mt-9">
              <div className="mx-auto w-full max-w-sm">
                {(() => {
                  const example = cvExamples[activeCvExample]
                  return <a
                    key={example.title}
                    href={example.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cv-showcase-card group block overflow-hidden rounded-[var(--radius-block)] bg-paper text-navy shadow-[0_16px_45px_rgba(0,0,0,0.28)] focus-visible:outline focus-visible:outline-4 focus-visible:outline-amber"
                    aria-label={`View ${example.title} CV example (opens in a new tab)`}
                  >
                    <div className="aspect-[3/4] overflow-hidden bg-white p-4 sm:p-6">
                      <img src={example.image} alt="" loading="lazy" className="h-full w-full object-contain object-top" />
                    </div>
                    <div className="flex min-h-16 items-center justify-between gap-2 border-t border-line px-4 py-3 sm:px-5">
                      <span className="text-base font-bold sm:text-lg">{example.title} CV</span>
                      <span aria-hidden="true" className="text-xl text-amber-dark">→</span>
                    </div>
                  </a>
                })()}
              </div>
              <div className="mx-auto mt-6 flex max-w-sm items-center justify-between gap-3">
                <button type="button" onClick={() => setActiveCvExample((activeCvExample + cvExamples.length - 1) % cvExamples.length)} className="min-h-12 min-w-12 border border-offwhite/30 text-xl hover:border-amber hover:text-amber" aria-label="Previous CV example">←</button>
                <div className="flex items-center gap-2" aria-label={`Example ${activeCvExample + 1} of ${cvExamples.length}`}>
                  {cvExamples.map((example, index) => <button key={example.title} type="button" onClick={() => setActiveCvExample(index)} aria-label={`Show ${example.title} CV example`} aria-current={activeCvExample === index ? 'true' : undefined} className={`h-3 w-3 rounded-full transition-colors ${activeCvExample === index ? 'bg-amber' : 'bg-offwhite/35 hover:bg-offwhite/70'}`} />)}
                </div>
                <button type="button" onClick={() => setActiveCvExample((activeCvExample + 1) % cvExamples.length)} className="min-h-12 min-w-12 border border-offwhite/30 text-xl hover:border-amber hover:text-amber" aria-label="Next CV example">→</button>
              </div>
              <button type="button" onClick={() => setCvCarouselPaused((paused) => !paused)} className="mx-auto mt-3 flex min-h-11 items-center text-sm font-bold text-offwhite/75 underline decoration-amber underline-offset-4 hover:text-amber">
                {cvCarouselPaused ? 'Play examples' : 'Pause examples'}
              </button>
            </div>
            <a href="#pricing" className="lift mt-8 inline-flex min-h-12 items-center bg-amber px-5 font-bold text-navy hover:bg-amber-dark">
              Get help with your CV
            </a>
          </div>
        </section>

        {/* 6. University & college applications */}
        <section id="applications" className="scroll-mt-20 bg-amber text-navy">
          <div className="mx-auto max-w-3xl px-5 py-16 lg:py-24">
            <p className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)]">University &amp; college</p>
            <h2 className="mt-4 text-[32px] font-bold leading-[1.08] tracking-tight sm:text-5xl">
              Tired of asking your family for help, or paying R30 at an internet cafe to do your applications?
            </h2>

            <Link to="/journey" className="lift mt-8 flex min-h-16 items-center bg-navy px-5 text-2xl font-bold text-amber">
              Finished matric? Start here
            </Link>
            <p className="mt-3 text-base font-medium">The guided journey is free. The packages below are only if you want ApplyReady to submit an application for you.</p>

            <p className="mt-8 rounded-[var(--radius-block)] bg-navy p-5 text-xl font-bold leading-snug text-offwhite sm:p-7 sm:text-2xl">
              ApplyReady does university applications for you.{' '}
              <span className="text-amber">From R20 per application.</span>
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4">
              {universityPackages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`tile-lift flex flex-col rounded-[var(--radius-block)] p-5 sm:p-7 ${
                    pkg.featured ? 'border-[3px] border-navy bg-amber text-navy' : 'bg-navy-raised text-offwhite'
                  }`}
                >
                  <h3 className="text-lg font-bold leading-tight sm:text-xl">{pkg.name}</h3>
                  <p className="mt-auto pt-6">
                    {pkg.compareAtLabel && <s className="mb-1 block text-xl font-medium">{pkg.compareAtLabel}</s>}
                    <span className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">{pkg.priceLabel}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => openForm(pkg.id)}
                    className={`lift mt-5 inline-flex min-h-12 items-center self-start px-5 text-base font-bold ${
                      pkg.featured ? 'lift-on-amber bg-navy text-offwhite hover:bg-navy-raised' : 'bg-amber text-navy hover:bg-amber-dark'
                    }`}
                  >
                    Add
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-4 text-lg font-bold">Save R20 on 5.</p>

            <button
              type="button"
              onClick={openCart}
              className="lift lift-on-amber mt-8 flex min-h-14 w-full items-center justify-center gap-3 rounded-[var(--radius-block)] bg-navy px-6 text-lg font-bold text-offwhite hover:bg-navy-raised sm:inline-flex sm:w-auto"
            >
              View cart
            </button>
          </div>
        </section>

        {/* 6. How it works */}
        <section id="how" className="scroll-mt-20 bg-navy">
          <div className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
            <h2 className="text-[44px] font-bold leading-[1.05] tracking-tight sm:text-6xl">
              How it <span className="text-amber">works.</span>
            </h2>
            <ol className="mt-10 grid gap-8 lg:grid-cols-3 lg:gap-10">
              {steps.map((step, i) => (
                <li key={step} className="step flex gap-5 border-t-2 border-navy-raised pt-6 lg:flex-col lg:gap-4">
                  <span aria-hidden className="step-num w-14 shrink-0 text-7xl font-bold leading-[0.85] text-amber lg:w-auto lg:text-8xl">
                    {i + 1}
                  </span>
                  <p className="text-lg leading-snug sm:text-xl">{step}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7. Final CTA */}
        <section className="bg-amber text-navy">
          <div className="mx-auto max-w-3xl px-5 py-20 text-center lg:py-28">
            <h2 className="text-[48px] font-bold leading-[1.05] tracking-tight sm:text-7xl">Ready to start?</h2>
            <p className="mx-auto mt-4 max-w-md text-lg sm:text-xl">
              Pick a package and send your details. A real person replies, usually within the hour.
            </p>
            <a
              href="#pricing"
              className="lift lift-on-amber mt-8 flex min-h-16 w-full items-center justify-center gap-3 rounded-[var(--radius-block)] bg-navy px-8 text-xl font-bold text-offwhite hover:bg-navy-raised sm:inline-flex sm:w-auto"
            >
              Choose a package
            </a>
            <p className="mt-4 text-lg font-bold">{phoneDisplay}</p>
          </div>
        </section>
      </main>

      {/* 8. Footer */}
      <footer className="bg-navy">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 pb-24 pt-12 md:flex-row md:items-end md:justify-between md:pb-12">
          <div>
            <div className="flex items-center gap-2.5">
              <Logo className="h-9 w-9" />
              <span className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">ApplyReady</span>
            </div>
            <p className="mt-4 text-base text-offwhite/80">Serving students and job seekers across South Africa.</p>
            <a
              href={TIKTOK_LINK}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="ApplyReady on TikTok"
              className="mt-4 inline-flex h-11 w-11 items-center justify-center rounded-full border border-offwhite/30 text-offwhite transition-colors duration-150 ease-out hover:border-amber hover:bg-amber hover:text-navy"
            >
              <TikTokIcon className="h-5 w-5" />
            </a>
          </div>
          <div className="text-base text-offwhite/80 md:text-right">
            <a href={`tel:${phoneDisplay}`} className="link-nudge inline-flex min-h-12 items-center font-bold text-offwhite hover:text-amber">
              {phoneDisplay}
            </a>
            <p>© ApplyReady</p>
          </div>
        </div>
      </footer>

      {showFloatingButton && (
        <button
          type="button"
          onClick={openCart}
          aria-label={`Open cart, ${count} items`}
          className="bob lift fixed bottom-4 right-4 z-40 flex h-14 items-center gap-2 rounded-full border-2 border-navy bg-amber px-4 text-sm font-bold text-navy hover:bg-amber-dark md:hidden"
        >
          Cart
          <span className="inline-flex h-6 min-w-6 items-center justify-center bg-navy px-1 text-xs text-amber">{count}</span>
        </button>
      )}

    </div>
  )
}

export const args = {
  phoneDisplay: '+27639816969',
  showLaunchTag: true,
  showFloatingButton: true,
}

export const argTypes = {
  phoneDisplay: { control: 'text' },
  showLaunchTag: { control: 'boolean' },
  showFloatingButton: { control: 'boolean' },
}

const TIKTOK_LINK = 'https://www.tiktok.com/@apply_ready'

const cvExamples = [
  {
    title: 'Personal assistant',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/personal-assistant-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/personal-assistant-CV-example.svg',
  },
  {
    title: 'Veterinary assistant',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/veterinary-assistant-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/veterinary-assistant-CV-example.svg',
  },
  {
    title: 'Architect',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/architect-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/cv-examples/architecture',
  },
  {
    title: 'Bank teller',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/bank-teller-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/bank-teller-CV-example.svg',
  },
  {
    title: 'Digital marketing',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/digital-marketing-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/digital-marketing-CV-example.svg',
  },
  {
    title: 'Event manager',
    image: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/event-manager-CV-example.svg',
    href: 'https://www.cvhelp.co.uk/wp-content/uploads/sites/2/2025/03/event-manager-CV-example.svg',
  },
]

const steps = [
  'Choose a package and add your name.',
  "Tell us the job ad or course, and upload your documents.",
  'Get your finished documents in 48-72 hours, plus one round of revisions.',
]
