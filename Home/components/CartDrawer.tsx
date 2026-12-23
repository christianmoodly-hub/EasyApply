import React, { useEffect, useId, useState } from 'react'

import { useCart } from '../cart/CartContext'
import { lineNeedsFiles } from '../cart/lineNeedsFiles'
import { formatRand, getPackage } from '../data/packages'

export function CartDrawer({ phoneDisplay }: { phoneDisplay: string }) {
  const { lines, total, isCartOpen, closeCart, openForm, removeLine, clearCart } = useCart()
  const titleId = useId()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!isCartOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) closeCart()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [isCartOpen, closeCart, submitting])

  if (!isCartOpen) return null

  async function onPlaceOrder() {
    setError('')
    setSubmitting(true)
    try {
      const { placeOrder } = await import('../lib/orders')
      const id = await placeOrder(lines)
      clearCart()
      setOrderId(id)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The order could not be sent. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function onClose() {
    if (submitting) return
    setOrderId(null)
    setError('')
    closeCart()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy/80" onMouseDown={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-navy text-offwhite shadow-[-8px_0_0_0_#081624]"
      >
        <div className="flex items-center justify-between border-b border-navy-raised px-5 py-4">
          <h2 id={titleId} className="text-2xl font-bold tracking-tight">
            {orderId ? 'Order received' : 'Cart'}
          </h2>
          <button type="button" onClick={onClose} className="min-h-12 px-2 text-base font-bold text-amber">
            Close
          </button>
        </div>

        {orderId ? (
          <div className="flex flex-1 flex-col px-5 py-8">
            <p className="text-lg leading-relaxed">
              We have your details and documents. A person will follow up on {phoneDisplay}, usually within the hour.
            </p>
            <p className="mt-6 text-sm font-bold uppercase tracking-wider text-amber">Reference</p>
            <p className="mt-2 break-all text-xl font-bold">{orderId}</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {lines.length === 0 ? (
                <p className="text-lg text-offwhite/80">Your cart is empty. Choose a package to start.</p>
              ) : (
                <ul className="space-y-4">
                  {lines.map((line) => {
                    const pkg = getPackage(line.packageId)
                    const needsFile = lineNeedsFiles(line)
                    return (
                      <li key={line.lineId} className="rounded-[var(--radius-block)] bg-navy-raised p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-bold">{pkg.name}</h3>
                            <p className="mt-1 text-base text-offwhite/80">{line.applicantName}</p>
                            {line.detail && <p className="mt-1 text-base text-offwhite/80">{line.detail}</p>}
                          </div>
                          <p className="shrink-0 text-2xl font-bold text-amber">{pkg.priceLabel}</p>
                        </div>
                        {needsFile && (
                          <p className="mt-3 text-sm font-bold text-amber">Upload the document again before placing the order.</p>
                        )}
                        <div className="mt-3 flex gap-4">
                          <button type="button" onClick={() => openForm(line.packageId, line.lineId)} className="min-h-10 font-bold text-offwhite underline decoration-amber decoration-2 underline-offset-4">
                            Edit
                          </button>
                          <button type="button" onClick={() => removeLine(line.lineId)} className="min-h-10 font-bold text-offwhite/70">
                            Remove
                          </button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
              {error && <p className="mt-4 text-base font-bold text-amber">{error}</p>}
            </div>
            <div className="border-t border-navy-raised px-5 py-5">
              <div className="flex items-center justify-between text-xl font-bold">
                <span>Total</span>
                <span>{formatRand(total)}</span>
              </div>
              <button
                type="button"
                onClick={onPlaceOrder}
                disabled={lines.length === 0 || submitting || lines.some(lineNeedsFiles)}
                className="lift mt-4 flex min-h-14 w-full items-center justify-center bg-amber px-6 text-lg font-bold text-navy hover:bg-amber-dark disabled:pointer-events-none disabled:opacity-50"
              >
                {submitting ? 'Sending order…' : 'Place order'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
