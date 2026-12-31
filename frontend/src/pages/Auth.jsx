import { t } from '../i18n.js'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { send } from '../api.js'
import { login } from '../session.js'

function AuthForm({ register }) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const { confirm, ...body } = Object.fromEntries(new FormData(event.currentTarget))
    if (register && confirm !== body.password) return setMessage(t('Passwords do not match.'))
    setBusy(true)
    setMessage('')
    try {
      if (register) {
        await send('POST', '/auth/register', body)
        navigate('/login', { state: { registered: true } })
      } else {
        login(await send('POST', '/auth/login', body))
        navigate('/')
      }
    } catch (e) {
      setMessage(e.message)
      setBusy(false)
    }
  }

  return (
    <>
      <h1>{register ? t('Create account') : t('Log in')}</h1>
      {state?.registered && <p>{t('Account created. You can log in now.')}</p>}
      <form onSubmit={submit} className="stack">
        {register && <label>{t('Full name')}<input name="fullName" required autoComplete="name" minLength={2} maxLength={60}
          pattern="[\p{L} .'\-]+" title={t('Letters, spaces, dots, apostrophes and hyphens only')} /></label>}
        <label>{t('Email')}<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>{t('Password')}<input name="password" type="password" required
          maxLength={64} minLength={register ? 8 : undefined}
          pattern={register ? '(?=.*[A-Za-z])(?=.*[0-9]).*' : undefined}
          title={register ? t('8–64 characters with at least one letter and one number') : undefined}
          autoComplete={register ? 'new-password' : 'current-password'} /></label>
        {register && <>
          <small>{t('Password: 8–64 characters, at least one letter and one number.')}</small>
          <label>{t('Repeat password')}<input name="confirm" type="password" required maxLength={64} autoComplete="new-password" /></label>
        </>}
        {message && <p role="alert">{message}</p>}
        <button disabled={busy}>{register ? t('Register') : t('Log in')}</button>
      </form>
      <p>{register
        ? <Link to="/login">{t('I already have an account')}</Link>
        : <Link to="/register">{t('Create an account')}</Link>}</p>
    </>
  )
}

export const Login = () => <AuthForm key="login" />
export const Register = () => <AuthForm key="register" register />
