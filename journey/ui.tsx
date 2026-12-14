import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Logo } from '../Home/components/Logo'
import { useCart } from '../Home/cart/CartContext'

export function JourneyFrame({ children }: { children: ReactNode }) {
  const { count, openCart } = useCart()
  return (
    <div className="min-h-full bg-navy font-sans text-offwhite">
      <header className="sticky top-0 z-30 border-b border-navy-raised bg-navy">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3 px-5 py-3">
          <Link to="/" className="logo-link flex min-h-12 items-center gap-2.5" aria-label="ApplyReady home">
            <Logo className="h-9 w-9 shrink-0" />
            <span className="text-xs font-bold uppercase tracking-[var(--tracking-wordmark)] text-amber">ApplyReady</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/profile" className="inline-flex min-h-12 items-center text-sm font-bold text-amber underline decoration-2 underline-offset-4">
              Profile
            </Link>
            <button type="button" onClick={openCart} className="lift inline-flex min-h-12 items-center gap-2 rounded-[var(--radius-block)] bg-amber px-4 text-sm font-bold text-navy">
              Cart
              <span className="inline-flex h-6 min-w-6 items-center justify-center bg-navy px-1 text-xs text-amber">{count}</span>
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-5 py-6">{children}</main>
    </div>
  )
}

export function JourneyButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`lift min-h-12 w-full rounded-[var(--radius-block)] bg-amber px-4 text-base font-bold text-navy hover:bg-amber-dark disabled:opacity-60 ${props.className ?? ''}`}
    />
  )
}

export function QuietButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-12 w-full rounded-[var(--radius-block)] border border-offwhite/30 px-4 text-base font-bold text-offwhite ${props.className ?? ''}`}
    />
  )
}

export const fieldClass =
  'mt-2 w-full min-h-12 rounded-[var(--radius-block)] border border-line bg-paper px-3 py-3 text-base text-navy outline-none focus:border-amber'

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null
  return <p className="mt-4 rounded-[var(--radius-block)] bg-paper px-3 py-3 text-sm font-medium text-navy">{children}</p>
}
