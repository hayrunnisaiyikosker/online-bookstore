import { useEffect, useState } from 'react'

import { request } from './session.js'

export function useApi(path) {
  const [state, setState] = useState({ path, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    setState({ path, loading: true })
    request(path, { signal: controller.signal })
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

export async function uploadCover(file) {
  const response = await request('/books/covers', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error?.message ?? 'Upload failed.')
  return result.cover_url
}

export async function send(method, path, body) {
  const response = await request(path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.status === 204) return null
  const result = await response.json().catch(() => null)
  if (!response.ok) {
    const error = result?.error ?? result
    const fields = error?.details
      ?.filter((d) => d.location)
      .map((d) => `${d.location.at(-1)}: ${d.message}`)
    throw new Error(fields?.length ? fields.join('; ') : (error?.message ?? 'Request failed.'))
  }
  return result
}
