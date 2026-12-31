// The token from the User Service; it lasts one hour.
const KEY = 'booknest.session'

function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY))
  } catch {
    return null
  }
}

export const getUser = () => read()?.user ?? null
export const login = ({ token, user }) => sessionStorage.setItem(KEY, JSON.stringify({ token, user }))
export const logout = () => sessionStorage.removeItem(KEY)

export function saveUser(user) {
  const session = read()
  if (session) login({ token: session.token, user: { ...session.user, ...user } })
}

export async function request(path, options = {}) {
  const token = read()?.token
  const headers = { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) }
  // Give up after 10 seconds, so a missing service never leaves a page loading.
  const signals = [options.signal, AbortSignal.timeout(10000)].filter(Boolean)
  let response
  try {
    response = await fetch(`/api${path}`, { ...options, headers, signal: AbortSignal.any(signals) })
  } catch (error) {
    if (error.name !== 'TimeoutError') throw error
    throw new Error('This service is not responding. Please try again later.')
  }
  // A 401 on the login form means a wrong password, so leave it to the form.
  if (response.status === 401 && !path.startsWith('/auth/')) {
    logout()
    window.location.assign('/login')
  }
  return response
}
