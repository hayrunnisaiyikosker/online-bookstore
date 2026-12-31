import { t } from '../i18n.js'
import { useState } from 'react'
import { Navigate } from 'react-router'
import { send, useApi } from '../api.js'
import { getUser, saveUser } from '../session.js'

export default function Profile() {
  return getUser() ? <ProfileForm /> : <Navigate to="/login" replace />
}

function ProfileForm() {
  const { data, error, loading } = useApi('/users/me')
  const [message, setMessage] = useState('')

  async function save(event) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    try {
      await send('PUT', '/users/me', { fullName: body.fullName })
      saveUser({ fullName: body.fullName })
      setMessage(t('Saved.'))
    } catch (e) {
      setMessage(e.message)
    }
  }

  if (loading) return <p>{t('Loading…')}</p>
  if (error) return <p role="alert">{error}</p>

  return (
    <>
      <h1>{t('Profile')}</h1>
      <form onSubmit={save} className="stack">
        <label>{t('Full name')}<input name="fullName" required defaultValue={data.user.fullName} /></label>
        <label>{t('Email')}<input type="email" readOnly value={data.user.email} /></label>
        {message && <p role="status">{message}</p>}
        <button>{t('Save')}</button>
      </form>
    </>
  )
}
