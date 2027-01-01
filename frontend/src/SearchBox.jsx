import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApi } from './api.js'
import Cover from './Cover.jsx'
import Icon from './Icon.jsx'
import { t } from './i18n.js'

function Suggestions({ query, close }) {
  const { data } = useApi(`/books?${new URLSearchParams({ q: query, page_size: 5 })}`)
  if (!data?.items.length) return null
  return (
    <ul className="suggestions">
      {data.items.map((book) => (
        <li key={book.id}>
          <Link to={`/books/${book.id}`} onClick={close}>
            <Cover book={book} />
            <span>{book.title}<small>{book.authors.map((a) => a.name).join(', ')}</small></span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default function SearchBox({ current }) {
  const navigate = useNavigate()
  const [text, setText] = useState(current)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  // Waits until typing pauses, to stay within the gateway's request limit.
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text])

  function search(event) {
    event.preventDefault()
    setOpen(false)
    const q = text.trim()
    navigate(q ? `/books?${new URLSearchParams({ q })}` : '/books')
  }

  return (
    <form onSubmit={search} role="search"
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <input name="q" aria-label={t('Search books')} placeholder={t('Title, author or ISBN')}
        maxLength={100} autoComplete="off" value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true) }} />
      <button aria-label={t('Search')}><Icon name="search" /></button>
      {open && query.length >= 2 && <Suggestions query={query} close={() => setOpen(false)} />}
    </form>
  )
}
