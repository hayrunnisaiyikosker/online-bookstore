import { Link, useNavigate, useSearchParams } from 'react-router'

export default function Header() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const current = params.get('q') ?? ''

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
      <nav><Link to="/books">Books</Link></nav>
    </header>
  )
}
