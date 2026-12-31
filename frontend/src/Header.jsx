import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'

import { useFavorites } from './favorites.js'
import Icon from './Icon.jsx'
import { getUser, logout } from './session.js'

export default function Header() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  useLocation()
  const current = params.get('q') ?? ''

  const user = getUser()
  const [favorites] = useFavorites()

  function search(event) {
    event.preventDefault()
    const q = new FormData(event.currentTarget).get('q').trim()
    navigate(q ? `/books?${new URLSearchParams({ q })}` : '/books')
  }

  return (
    <header>
      <Link to="/" className="brand">BookNest</Link>
      <form onSubmit={search} role="search" key={current}>
        <input name="q" aria-label="Search books" placeholder="Title, author or ISBN"
          maxLength={100} defaultValue={current} />
        <button aria-label="Search"><Icon name="search" /></button>
      </form>
      <nav className="tags">
        <Link to="/books"><Icon name="book" />Books</Link>
        <Link to="/favorites"><Icon name="heart" />Favorites{favorites.length > 0 && ` (${favorites.length})`}</Link>
        {user?.role?.toLowerCase() === 'admin' && <Link to="/admin/books"><Icon name="admin" />Admin</Link>}
        {user && user.role !== 'ADMIN' && <Link to="/cart"><Icon name="cart" />My Cart</Link>}
        {user && user.role !== 'ADMIN' && <Link to="/orders"><Icon name="orders" />My Orders</Link>}
        {user ? (
          <>
            <Link to="/profile"><Icon name="user" />{user.fullName}</Link>
            <button onClick={() => { logout(); navigate('/') }}>Log out</button>
          </>
        ) : <Link to="/login"><Icon name="user" />Log in</Link>}
      </nav>
    </header>
  )
}
