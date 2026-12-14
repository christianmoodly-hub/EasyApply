import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'

import { CartDrawer } from '../Home/components/CartDrawer'
import { PackageFormModal } from '../Home/components/PackageFormModal'
import Home, { args } from '../Home'

const JourneyApp = lazy(() => import('../journey/JourneyApp'))
const ProfileScreen = lazy(() => import('../journey/screens/ProfileScreen'))

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/profile"
          element={
            <Suspense fallback={<p className="bg-navy p-5 text-offwhite">Loading…</p>}>
              <ProfileScreen />
            </Suspense>
          }
        />
        <Route
          path="/journey/*"
          element={
            <Suspense fallback={<p className="bg-navy p-5 text-offwhite">Loading…</p>}>
              <JourneyApp />
            </Suspense>
          }
        />
      </Routes>
      <PackageFormModal />
      <CartDrawer phoneDisplay={args.phoneDisplay} />
    </>
  )
}
