import { language, switchLanguage, t } from './i18n.js'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'

import { useFavorites } from './favorites.js'
import Icon from './Icon.jsx'
import SearchBox from './SearchBox.jsx'
import { getUser, logout } from './session.js'

export default function Header() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  useLocation()
  const current = params.get('q') ?? ''

  const user = getUser()
  const [favorites] = useFavorites()

  return (
    <header>
      <Link to="/" className="brand">BookNest</Link>
      <SearchBox current={current} key={current} />
      <nav className="tags">
        <Link to="/books"><Icon name="book" />{t('Books')}</Link>
        <Link to="/favorites"><Icon name="heart" />{t('Favorites')}{favorites.length > 0 && ` (${favorites.length})`}</Link>
        {user?.role?.toLowerCase() === 'admin' && <Link to="/admin/books"><Icon name="admin" />{t('Admin')}</Link>}
        {user && user.role !== 'ADMIN' && <Link to="/cart"><Icon name="cart" />{t('My Cart')}</Link>}
        {user && user.role !== 'ADMIN' && <Link to="/orders"><Icon name="orders" />{t('My Orders')}</Link>}
        {user ? (
          <>
            <Link to="/profile"><Icon name="user" />{user.fullName}</Link>
            <button onClick={() => { logout(); navigate('/') }}>{t('Log out')}</button>
          </>
        ) : <Link to="/login"><Icon name="user" />{t('Log in')}</Link>}
        <button className="quiet" onClick={switchLanguage} lang={language === 'tr' ? 'en' : 'tr'}>
          {language === 'tr' ? 'English' : 'Türkçe'}
        </button>
      </nav>
    </header>
  )
}
