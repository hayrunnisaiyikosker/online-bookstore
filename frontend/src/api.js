import { useEffect, useState } from 'react'

export function useApi(path) {
  const [state, setState] = useState({ path, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    setState({ path, loading: true })
    fetch(`/api${path}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null)
        if (!response.ok || !body) {
          throw new Error(body?.error?.message ?? 'The catalog is unavailable.')
        }
        setState({ path, data: body })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ path, error: error.message })
      })
    return () => controller.abort()
  }, [path])

  // Never show the previous page's data while the new one loads.
  return state.path === path ? state : { loading: true }
}

export async function send(method, path, body) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 204) return null
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const error = result?.error
    const fields = error?.details
      ?.filter((d) => d.location)
      .map((d) => `${d.location.at(-1)}: ${d.message}`)
    throw new Error(fields?.length ? fields.join('; ') : (error?.message ?? 'Request failed.'))
  }
  return result
}
