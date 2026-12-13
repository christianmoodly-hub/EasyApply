import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { getPackage, packages, type PackageId } from '../data/packages'
import type { CartLine, StoredCartLine } from './types'

const STORAGE_KEY = 'applyready-cart'

type FormRequest = {
  packageId: PackageId
  lineId?: string
  prefill?: { detail?: string; applicantName?: string }
}

type CartContextValue = {
  lines: CartLine[]
  count: number
  total: number
  isCartOpen: boolean
  form: FormRequest | null
  openCart: () => void
  closeCart: () => void
  openForm: (packageId: PackageId, lineId?: string, prefill?: { detail?: string; applicantName?: string }) => void
  closeForm: () => void
  upsertLine: (line: CartLine) => void
  removeLine: (lineId: string) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

function loadStored(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as StoredCartLine[]
    if (!Array.isArray(parsed)) return []
    const known = new Set(packages.map((pkg) => pkg.id))
    return parsed
      .filter((line) => line && typeof line.lineId === 'string' && known.has(line.packageId))
      .map((line) => ({
        lineId: line.lineId,
        packageId: line.packageId,
        applicantName: line.applicantName ?? '',
        detail: line.detail ?? '',
        cvDetails: line.cvDetails && typeof line.cvDetails === 'object' ? line.cvDetails : {},
        files: [],
        storedFiles: Array.isArray(line.storedFiles) ? line.storedFiles : [],
      }))
  } catch {
    return []
  }
}

function persist(lines: CartLine[]) {
  const stored: StoredCartLine[] = lines.map((line) => ({
    lineId: line.lineId,
    packageId: line.packageId,
    applicantName: line.applicantName,
    detail: line.detail,
    cvDetails: line.cvDetails ?? {},
    storedFiles:
      line.files.length > 0
        ? line.files.map((file) => ({ uploadId: file.uploadId, name: file.file.name }))
        : line.storedFiles,
  }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored))
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => (typeof localStorage === 'undefined' ? [] : loadStored()))
  const [isCartOpen, setCartOpen] = useState(false)
  const [form, setForm] = useState<FormRequest | null>(null)

  useEffect(() => {
    persist(lines)
  }, [lines])

  const openCart = useCallback(() => setCartOpen(true), [])
  const closeCart = useCallback(() => setCartOpen(false), [])
  const openForm = useCallback((packageId: PackageId, lineId?: string, prefill?: { detail?: string; applicantName?: string }) => {
    setForm({ packageId, lineId, prefill })
  }, [])
  const closeForm = useCallback(() => setForm(null), [])

  const upsertLine = useCallback((line: CartLine) => {
    setLines((current) => {
      const index = current.findIndex((item) => item.lineId === line.lineId)
      if (index === -1) return [...current, line]
      const next = current.slice()
      next[index] = line
      return next
    })
    setForm(null)
    setCartOpen(true)
  }, [])

  const removeLine = useCallback((lineId: string) => {
    setLines((current) => current.filter((line) => line.lineId !== lineId))
  }, [])

  const clearCart = useCallback(() => setLines([]), [])

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + getPackage(line.packageId).price, 0),
    [lines],
  )

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.length,
      total,
      isCartOpen,
      form,
      openCart,
      closeCart,
      openForm,
      closeForm,
      upsertLine,
      removeLine,
      clearCart,
    }),
    [lines, total, isCartOpen, form, openCart, closeCart, openForm, closeForm, upsertLine, removeLine, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used within CartProvider')
  return value
}
