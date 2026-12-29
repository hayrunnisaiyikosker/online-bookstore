import { useState } from 'react'
import { Link } from 'react-router'
import { send, useApi } from '../api.js'

function List({ resource, title }) {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error } = useApi(`/books/${resource}?page_size=100&v=${version}`)

  async function run(method, path, body) {
    try {
      await send(method, path, body)
      setMessage('')
      setVersion((v) => v + 1)
    } catch (e) {
      setMessage(e.message)
    }
  }

  function submit(event, method, path) {
    event.preventDefault()
    const form = event.currentTarget
    run(method, path, { name: new FormData(form).get('name') })
    if (method === 'POST') form.reset()
  }

  return (
    <section>
      <h2>{title}</h2>
      {(error || message) && <p role="alert">{error || message}</p>}
      <form onSubmit={(e) => submit(e, 'POST', `/books/${resource}`)}>
        <input name="name" required aria-label={`New name in ${title}`} />
        <button>Add</button>
      </form>
      {data?.items.map((item) => (
        <form key={item.id + item.name} onSubmit={(e) => submit(e, 'PATCH', `/books/${resource}/${item.id}`)}>
          <input name="name" required defaultValue={item.name} aria-label={item.name} />
          <button>Rename</button>
          <button type="button" onClick={() => window.confirm(`Delete “${item.name}”?`) &&
            run('DELETE', `/books/${resource}/${item.id}`)}>Delete</button>
        </form>
      ))}
    </section>
  )
}

export default function AdminLists() {
  return (
    <>
      <Link to="/admin/books">← Catalog</Link>
      <h1>Authors, genres, publishers</h1>
      <List resource="authors" title="Authors" />
      <List resource="genres" title="Genres" />
      <List resource="publishers" title="Publishers" />
    </>
  )
}
