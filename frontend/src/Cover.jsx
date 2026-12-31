import { t } from './i18n.js'
// Books without a cover image get an original one drawn from their title.
const COLORS = [
  ['#2f4a3a', '#d9c9a3'], ['#9c4a2f', '#f2dcc2'], ['#263d5a', '#c9d6e3'],
  ['#e8dfcc', '#2f4a3a'], ['#c08a2e', '#2b2418'], ['#4a2f45', '#e6cfd9'],
]

const MOTIFS = [
  <circle cx="100" cy="205" r="52" />,
  <path d="M30 255 100 140l70 115z" />,
  <path d="M0 190q50-40 100 0t100 0v30q-50 40-100 0T0 220z" />,
  <path d="M45 260v-60a55 55 0 0 1 110 0v60z" />,
  <path d="M40 160h55v55H40zM105 215h55v55h-55z" />,
]

export default function Cover({ book }) {
  if (book.cover_url) {
    return <img className="cover" src={book.cover_url} alt={t('Cover of {x}', book.title)} />
  }
  const seed = [...book.title].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 0)
  const [background, ink] = COLORS[seed % COLORS.length]
  return (
    <div className="cover art" style={{ background, color: ink }} aria-hidden="true">
      <svg viewBox="0 0 200 300" fill="currentColor">{MOTIFS[(seed >>> 4) % MOTIFS.length]}</svg>
      <span>{book.title}</span>
      <small>{book.authors.map((a) => a.name).join(', ')}</small>
    </div>
  )
}
