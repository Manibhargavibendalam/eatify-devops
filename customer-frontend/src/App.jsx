import React from 'react'
import LandingPage from './eatify/pages/LandingPage'
import './App.css'
import { Routes,Route } from 'react-router-dom'
import ProductMenu from './eatify/components/ProductMenu'
import Login from './eatify/pages/Login'
import Signup from './eatify/pages/Signup'
import Cart from './eatify/pages/Cart'
import Payment from './eatify/pages/Payment'
import Orders from './eatify/pages/Orders'
import Addresses from './eatify/pages/Addresses'


const App = () => {
  return (
    <div>
      <Routes>
          <Route path="/" element={<LandingPage/>} />
          <Route path="/products/:firmId/:firmName" element={<ProductMenu/>}/>
          <Route path="/login" element={<Login/>} />
          <Route path="/signup" element={<Signup/>} />
          <Route path="/cart" element={<Cart/>} />
          <Route path="/payment" element={<Payment/>} />
          <Route path="/orders" element={<Orders/>} />
          <Route path="/addresses" element={<Addresses/>} />
      </Routes>
    </div>
  )
}

export default App
