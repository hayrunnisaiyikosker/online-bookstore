import { t } from '../i18n.js'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { send, uploadCover, useApi } from '../api.js'

export default function AdminBookForm() {
  const { id } = useParams()
  const isNew = id === 'new'
  // For a new book there is nothing to load; /books/genres is a harmless placeholder.
  const book = useApi(isNew ? '/books/genres?page_size=1' : `/books/admin/${encodeURIComponent(id)}`)
  const authors = useApi('/books/authors?page_size=100')
  const genres = useApi('/books/genres?page_size=100')
  const publishers = useApi('/books/publishers?page_size=100')

  const all = [book, authors, genres, publishers]
  const failed = all.find((r) => r.error)
  if (failed) return <p role="alert">{failed.error}</p>
  if (all.some((r) => r.loading)) return <p>{t('Loading…')}</p>

  return <Fields key={id} book={isNew ? null : book.data} authors={authors.data.items}
    genres={genres.data.items} publishers={publishers.data.items} />
}

function Fields({ book, authors, genres, publishers }) {
  const navigate = useNavigate()
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name) => form.get(name).trim() || null
    const body = {
      title: form.get('title'),
      price: form.get('price'),
      author_ids: form.getAll('author_ids'),
      genre_ids: form.getAll('genre_ids'),
      publisher_id: form.get('publisher_id') || null,
      publication_year: text('publication_year') && Number(form.get('publication_year')),
      isbn: text('isbn'),
      description: text('description'),
      cover_url: text('cover_url'),
    }
    if (!body.author_ids.length) return setMessage(t('Choose at least one author.'))
    const stock = Number(form.get('stock_quantity'))
    if (!book) body.stock_quantity = stock
    else if (stock !== book.stock_quantity) {
      Object.assign(body, { stock_quantity: stock, expected_stock_quantity: book.stock_quantity })
    }
    // Keep the saved author order; newly ticked authors go last.
    const before = book?.authors.map((a) => a.id) ?? []
    const rank = (a) => (before.includes(a) ? before.indexOf(a) : before.length)
    body.author_ids.sort((a, b) => rank(a) - rank(b))

    setSaving(true)
    try {
      const file = form.get('cover_file')
      if (file.size) body.cover_url = await uploadCover(file)
      await send(book ? 'PATCH' : 'POST', book ? `/books/${book.id}` : '/books', body)
      navigate('/admin/books')
    } catch (e) {
      setMessage(e.message)
      setSaving(false)
    }
  }

  const input = (label, name, props) => (
    <label>{label}<input name={name} defaultValue={book?.[name] ?? ''} {...props} /></label>
  )
  const choices = (legend, name, items, selected = []) => (
    <fieldset>
      <legend>{legend}</legend>
      {items.map((item) => (
        <label key={item.id} className="check">
          <input type="checkbox" name={name} value={item.id}
            defaultChecked={selected.some((s) => s.id === item.id)} />
          {item.name}
        </label>
      ))}
    </fieldset>
  )

  return (
    <>
      <h1>{book ? t('Edit book') : t('Add book')}</h1>
      <form onSubmit={save} className="stack">
        {input(t('Title'), 'title', { required: true, maxLength: 300 })}
        {input(t('Price (TL)'), 'price', { required: true, type: 'number', min: 0, step: '0.01' })}
        {input(t('Stock'), 'stock_quantity', { required: true, type: 'number', min: 0 })}
        {choices(t('Authors'), 'author_ids', authors, book?.authors)}
        {choices(t('Genres'), 'genre_ids', genres, book?.genres)}
        <label>{t('Publisher')}
          <select name="publisher_id" defaultValue={book?.publisher?.id ?? ''}>
            <option value="">{t('None')}</option>
            {publishers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        {input(t('Year'), 'publication_year', { type: 'number', min: 1, max: 2100 })}
        {input(t('ISBN'), 'isbn')}
        <label>{t('Cover photo (JPEG, PNG or WebP, max 2 MB)')}
          <input type="file" name="cover_file" accept="image/jpeg,image/png,image/webp" />
        </label>
        {input(t('Or cover image URL'), 'cover_url')}
        <label>{t('Description')}<textarea name="description" rows="5" defaultValue={book?.description ?? ''} /></label>
        {message && <p role="alert">{message}</p>}
        <button disabled={saving}>{saving ? t('Saving…') : t('Save')}</button>
      </form>
    </>
  )
}
