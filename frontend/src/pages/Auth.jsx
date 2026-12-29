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
    const body = Object.fromEntries(new FormData(event.currentTarget))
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
      <h1>{register ? 'Create account' : 'Log in'}</h1>
      {state?.registered && <p>Account created. You can log in now.</p>}
      <form onSubmit={submit} className="stack">
        {register && <label>Full name<input name="fullName" required autoComplete="name" /></label>}
        <label>Email<input name="email" type="email" required autoComplete="email" /></label>
        <label>Password<input name="password" type="password" required
          minLength={register ? 8 : undefined}
          autoComplete={register ? 'new-password' : 'current-password'} /></label>
        {message && <p role="alert">{message}</p>}
        <button disabled={busy}>{register ? 'Register' : 'Log in'}</button>
      </form>
      <p>{register
        ? <Link to="/login">I already have an account</Link>
        : <Link to="/register">Create an account</Link>}</p>
    </>
  )
}

export const Login = () => <AuthForm key="login" />
export const Register = () => <AuthForm key="register" register />
