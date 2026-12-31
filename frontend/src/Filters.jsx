import { t } from './i18n.js'
import { useState } from 'react'
import { useApi } from './api.js'

const RANGES = [
  ['Any price', '', ''],
  ['Up to 150 TL', '', '150'],
  ['150.01 – 300 TL', '150.01', '300'],
  ['Over 300 TL', '300.01', ''],
]

export default function Filters({ params, update, clear }) {
  const [open, setOpen] = useState(false)
  const genres = useApi('/books/genres?page_size=100')
  const authors = useApi('/books/authors?page_size=100')
  const publishers = useApi('/books/publishers?page_size=100')

  const select = (label, name, result) => (
    <label>{label}
      <select value={params.get(name) ?? ''} onChange={(e) => update(name, e.target.value)}>
        <option value="">{t('All')}</option>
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
    <aside className={open ? 'stack filters open' : 'stack filters'} aria-label={t('Filters')}>
      <button className="toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? t('Hide filters') : t('Show filters')}
      </button>
      <div>
        <strong>{t('Genres')}</strong>
        {[{ id: '', name: t('All books') }, ...(genres.data?.items ?? [])].map((g) => (
          <button key={g.id} className="option" aria-pressed={(params.get('genre_id') ?? '') === g.id}
            onClick={() => update('genre_id', g.id)}>{g.name}</button>
        ))}
      </div>
      <div>
        <strong>{t('Price')}</strong>
        {RANGES.map(([label, min, max]) => (
          <button key={label} className="option"
            aria-pressed={(params.get('min_price') ?? '') === min && (params.get('max_price') ?? '') === max}
            onClick={() => update({ min_price: min, max_price: max })}>{t(label)}</button>
        ))}
      </div>
      {select(t('Author'), 'author_id', authors)}
      {select(t('Publisher'), 'publisher_id', publishers)}
      <form onSubmit={setPrice} key={`${params.get('min_price')}-${params.get('max_price')}`}>
        <input name="min" type="number" min="0" placeholder="Min TL" aria-label={t('Minimum price')} defaultValue={params.get('min_price') ?? ''} />
        <input name="max" type="number" min="0" placeholder="Max TL" aria-label={t('Maximum price')} defaultValue={params.get('max_price') ?? ''} />
        <button>{t('Apply price')}</button>
      </form>
      <label className="check">
        <input type="checkbox" checked={params.get('in_stock') === 'true'}
          onChange={(e) => update('in_stock', e.target.checked ? 'true' : '')} />
        {t('In stock only')}
      </label>
      <button className="quiet" onClick={clear}>{t('Clear filters')}</button>
    </aside>
  )
}
