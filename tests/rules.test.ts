import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { ref, uploadString } from 'firebase/storage'
import { afterAll, beforeAll, describe, it } from 'vitest'

const projectId = 'demo-easyapply'

let testEnv: Awaited<ReturnType<typeof initializeTestEnvironment>>

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    storage: { rules: readFileSync('storage.rules', 'utf8') },
  })
})

afterAll(async () => {
  await testEnv?.cleanup()
})

describe('security rules', () => {
  it('lets a learner read and write only their profile', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore()
    await assertSucceeds(setDoc(doc(alice, 'users/alice'), { dateOfBirth: '2008-01-01' }))
    await assertFails(setDoc(doc(alice, 'users/bob'), { dateOfBirth: '2008-01-01' }))
    const outsider = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(outsider, 'users/alice')))
  })

  it('publishes the catalogue and blocks client edits', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore()
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'institutions/uj'), { name: 'University of Johannesburg' })
    })
    await assertSucceeds(getDoc(doc(alice, 'institutions/uj')))
    await assertFails(setDoc(doc(alice, 'programmes/one'), { name: 'Invented' }))
    await assertFails(setDoc(doc(alice, 'bursaries/one'), { title: 'Invented' }))
    await assertFails(setDoc(doc(alice, 'careers/one'), { name: 'Invented' }))
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'careers/accountant'), { name: 'Accountant' })
    })
    await assertSucceeds(getDoc(doc(alice, 'careers/accountant')))
  })

  it('keeps orders create-only for the signed-in person', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore()
    const order = doc(alice, 'orders/order-1')
    await assertSucceeds(setDoc(order, {
      uid: 'alice',
      total: 20,
      items: [{ lineId: '1' }],
      files: [],
    }))
    await assertFails(updateDoc(order, { total: 0 }))
    const bob = testEnv.authenticatedContext('bob').firestore()
    await assertFails(getDoc(doc(bob, 'orders/order-1')))
  })

  it('denies client access to the statement read counter', async () => {
    const alice = testEnv.authenticatedContext('alice').firestore()
    const counter = doc(alice, 'statementReadLimits/alice')
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'statementReadLimits/alice'), { day: '2026-12-23', count: 1 })
    })
    await assertFails(getDoc(counter))
    await assertFails(setDoc(counter, { day: '2026-12-23', count: 0 }))
    const outsider = testEnv.unauthenticatedContext().firestore()
    await assertFails(getDoc(doc(outsider, 'statementReadLimits/alice')))
  })

  it('stores a learner file only under their own id', async () => {
    const alice = testEnv.authenticatedContext('alice').storage()
    await assertSucceeds(uploadString(ref(alice, 'users/alice/statements/results.pdf'), 'pdf', 'raw', { contentType: 'application/pdf' }))
    await assertFails(uploadString(ref(alice, 'users/bob/statements/results.pdf'), 'pdf', 'raw', { contentType: 'application/pdf' }))
  })
})
