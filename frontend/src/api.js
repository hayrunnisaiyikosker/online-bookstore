import { useEffect, useState } from 'react'

export function useApi(path) {
  const [state, setState] = useState({ path, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    setState({ path, loading: true })
    fetch(`/api/v1${path}`, { signal: controller.signal })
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
