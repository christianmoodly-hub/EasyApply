import { describe, expect, it } from 'vitest'

import {
  consumeDailyRead,
  DAILY_READ_LIMIT,
  isAllowedStatement,
  LIMIT_MESSAGE,
  MAX_STATEMENT_BYTES,
  statementSizeBytes,
} from './readStatement.js'

function memoryDb() {
  const docs = new Map<string, Record<string, unknown>>()
  return {
    collection(name: string) {
      return {
        doc(id: string) {
          return { path: `${name}/${id}` }
        },
      }
    },
    async runTransaction<T>(fn: (tx: {
      get: (ref: { path: string }) => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined }>
      set: (ref: { path: string }, data: Record<string, unknown>) => void
    }) => Promise<T>) {
      const tx = {
        async get(ref: { path: string }) {
          const data = docs.get(ref.path)
          return { exists: Boolean(data), data: () => data }
        },
        set(ref: { path: string }, data: Record<string, unknown>) {
          docs.set(ref.path, data)
        },
      }
      return fn(tx)
    },
    docs,
  }
}

describe('statement read limit', () => {
  it('allows five reads in a day and then returns the limit message', async () => {
    const db = memoryDb()
    const now = new Date('2026-12-23T10:00:00+02:00')
    for (let i = 0; i < DAILY_READ_LIMIT; i += 1) {
      await consumeDailyRead(db as never, 'learner-1', now)
    }
    expect(db.docs.get('statementReadLimits/learner-1')).toEqual({ day: '2026-12-23', count: 5 })
    await expect(consumeDailyRead(db as never, 'learner-1', now)).rejects.toMatchObject({
      message: LIMIT_MESSAGE,
      code: 'resource-exhausted',
    })
    expect(LIMIT_MESSAGE).toBe("You've used today's limit. You can still type your marks.")
  })

  it('starts a new count on the next Johannesburg day', async () => {
    const db = memoryDb()
    const today = new Date('2026-12-23T22:00:00+02:00')
    for (let i = 0; i < DAILY_READ_LIMIT; i += 1) {
      await consumeDailyRead(db as never, 'learner-1', today)
    }
    await consumeDailyRead(db as never, 'learner-1', new Date('2026-12-24T00:30:00+02:00'))
    expect(db.docs.get('statementReadLimits/learner-1')).toEqual({ day: '2026-12-24', count: 1 })
  })
})

describe('statement file checks', () => {
  it('accepts PDF and image files only', () => {
    expect(isAllowedStatement('application/pdf', 'users/a/statements/results.pdf')).toBe(true)
    expect(isAllowedStatement('image/jpeg', 'users/a/statements/photo.jpg')).toBe(true)
    expect(isAllowedStatement('application/msword', 'users/a/statements/notes.doc')).toBe(false)
  })

  it('rejects files over 10 MB', () => {
    expect(statementSizeBytes({ size: String(MAX_STATEMENT_BYTES) })).toBe(MAX_STATEMENT_BYTES)
    expect(statementSizeBytes({ size: String(MAX_STATEMENT_BYTES + 1) }) > MAX_STATEMENT_BYTES).toBe(true)
  })
})
