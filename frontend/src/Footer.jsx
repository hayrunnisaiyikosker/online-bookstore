import { Link } from 'react-router'
import { t } from './i18n.js'

export default function Footer() {
  return (
    <footer>
      <strong>BookNest</strong>
      <nav aria-label={t('Footer')}>
        <Link to="/">{t('Home')}</Link>
        <Link to="/books">{t('Books')}</Link>
        <Link to="/favorites">{t('Favorites')}</Link>
      </nav>
      <p>{t('SFWE415 Software Architecture project, Group 3. Demo store, no real sales.')}</p>
    </footer>
  )
}
