import { t } from './i18n.js'
export default function Pagination({ page, total, onChange }) {
  if (total <= 1) return null
  const numbers = Array.from({ length: total }, (_, i) => i + 1)
    .filter((n) => n === 1 || n === total || Math.abs(n - page) <= 1)

  function go(n) {
    onChange(n)
    window.scrollTo({ top: 0 })
  }

  return (
    <nav className="pager" aria-label={t('Pages')}>
      <button disabled={page <= 1} onClick={() => go(page - 1)}>{t('Previous')}</button>
      {numbers.map((n, i) => (
        <span key={n}>
          {i > 0 && n - numbers[i - 1] > 1 && '… '}
          <button className={n === page ? undefined : 'quiet'}
            aria-current={n === page ? 'page' : undefined} onClick={() => go(n)}>{n}</button>
        </span>
      ))}
      <button disabled={page >= total} onClick={() => go(page + 1)}>{t('Next')}</button>
    </nav>
  )
}
