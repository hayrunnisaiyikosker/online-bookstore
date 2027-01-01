import { language, t } from './i18n.js'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import Home from './pages/Home.jsx'
import Header from './Header.jsx'
import Books from './pages/Books.jsx'
import BookDetails from './pages/BookDetails.jsx'
import AdminBooks from './pages/AdminBooks.jsx'
import AdminBookForm from './pages/AdminBookForm.jsx'
import AdminLists from './pages/AdminLists.jsx'
import { Login, Register } from './pages/Auth.jsx'
import Profile from './pages/Profile.jsx'
import Favorites from './pages/Favorites.jsx'
import Cart from './pages/Cart.jsx'
import Orders from './pages/Orders.jsx'
import OrderDetails from './pages/OrderDetails.jsx'
import AdminOrders from './pages/AdminOrders.jsx'
import RequireAdmin from './RequireAdmin.jsx'
import Footer from './Footer.jsx'
import './styles.css'

document.documentElement.lang = language

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Header />
    <main>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/books" element={<Books />} />
        <Route path="/books/:id" element={<BookDetails />} />
        <Route element={<RequireAdmin />}>
          <Route path="/admin/books" element={<AdminBooks />} />
          <Route path="/admin/books/:id" element={<AdminBookForm />} />
          <Route path="/admin/lists" element={<AdminLists />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/orders/:id" element={<OrderDetails />} />
        <Route path="*" element={<p>{t('Page not found.')}</p>} />
      </Routes>
    </main>
    <Footer />
  </BrowserRouter>,
)
