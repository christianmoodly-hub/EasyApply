import React from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { CartProvider } from '../Home/cart/CartContext'
import Home from '../Home/index'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <CartProvider>
      <Home />
    </CartProvider>
  </React.StrictMode>,
)
