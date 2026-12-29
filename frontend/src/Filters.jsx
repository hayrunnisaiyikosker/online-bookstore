import { useApi } from './api.js'

export default function Filters({ params, update, clear }) {
  const genres = useApi('/books/genres?page_size=100')
  const authors = useApi('/books/authors?page_size=100')
  const publishers = useApi('/books/publishers?page_size=100')

  const select = (label, name, result) => (
    <label>{label}
      <select value={params.get(name) ?? ''} onChange={(e) => update(name, e.target.value)}>
        <option value="">All</option>
        {result.data?.items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
    </label>
  )

  function setPrice(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    let [min, max] = [form.get('min'), form.get('max')]
    if (min && max && Number(min) > Number(max)) [min, max] = [max, min]
    // Both values change at once, so build them into one update.
    update({ min_price: min, max_price: max })
  }

  return (
    <aside className="stack filters" aria-label="Filters">
      {select('Genre', 'genre_id', genres)}
      {select('Author', 'author_id', authors)}
      {select('Publisher', 'publisher_id', publishers)}
      <form onSubmit={setPrice} key={`${params.get('min_price')}-${params.get('max_price')}`}>
        <input name="min" type="number" min="0" placeholder="Min TL" aria-label="Minimum price" defaultValue={params.get('min_price') ?? ''} />
        <input name="max" type="number" min="0" placeholder="Max TL" aria-label="Maximum price" defaultValue={params.get('max_price') ?? ''} />
        <button>Apply price</button>
      </form>
      <label className="check">
        <input type="checkbox" checked={params.get('in_stock') === 'true'}
          onChange={(e) => update('in_stock', e.target.checked ? 'true' : '')} />
        In stock only
      </label>
      <button className="quiet" onClick={clear}>Clear filters</button>
    </aside>
  )
}
