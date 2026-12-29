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
  const response = await fetch(`/api${path}`, { ...options, headers })
  // A 401 on the login form means a wrong password, so leave it to the form.
  if (response.status === 401 && !path.startsWith('/auth/')) {
    logout()
    window.location.assign('/login')
  }
  return response
}
