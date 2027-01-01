import { Navigate, Outlet } from 'react-router'
import { t } from './i18n.js'
import { getUser } from './session.js'

// Only hides the screens; the gateway is what protects the data.
export default function RequireAdmin() {
  const user = getUser()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'ADMIN') return <p role="alert">{t('This page is for administrators only.')}</p>
  return <Outlet />
}
