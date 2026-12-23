import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router-dom'

import Home, { args } from '../Home'
import { useCart } from '../Home/cart/CartContext'

const JourneyApp = lazy(() => import('../journey/JourneyApp'))
const ProfileScreen = lazy(() => import('../journey/screens/ProfileScreen'))
const CartDrawer = lazy(() => import('../Home/components/CartDrawer').then((mod) => ({ default: mod.CartDrawer })))
const PackageFormModal = lazy(() =>
  import('../Home/components/PackageFormModal').then((mod) => ({ default: mod.PackageFormModal })),
)

function CartHost() {
  const { isCartOpen, form } = useCart()
  const [cartReady, setCartReady] = useState(false)
  const [formReady, setFormReady] = useState(false)

  useEffect(() => {
    if (isCartOpen) setCartReady(true)
  }, [isCartOpen])

  useEffect(() => {
    if (form) setFormReady(true)
  }, [form])

  return (
    <>
      {formReady && (
        <Suspense fallback={null}>
          <PackageFormModal />
        </Suspense>
      )}
      {cartReady && (
        <Suspense fallback={null}>
          <CartDrawer phoneDisplay={args.phoneDisplay} />
        </Suspense>
      )}
    </>
  )
}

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
      <CartHost />
    </>
  )
}
