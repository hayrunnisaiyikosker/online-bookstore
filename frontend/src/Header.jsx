import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'

import { getUser, logout } from './session.js'

export default function Header() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  useLocation()
  const current = params.get('q') ?? ''

  const user = getUser()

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
        <button>Search</button>
      </form>
      <nav className="tags">
        <Link to="/books">Books</Link>
        <Link to="/favorites">Favorites</Link>
        {user?.role?.toLowerCase() === 'admin' && <Link to="/admin/books">Admin</Link>}
        {user ? (
          <>
            <Link to="/profile">{user.fullName}</Link>
            <button onClick={() => { logout(); navigate('/') }}>Log out</button>
          </>
        ) : <Link to="/login">Log in</Link>}
      </nav>
    </header>
  )
}
