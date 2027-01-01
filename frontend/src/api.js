import { useEffect, useState } from 'react'

import { request } from './session.js'
import { t } from './i18n.js'

// The catalog sends {"error": {"message"}}; the gateway and User Service send {"error": "text"}.
const errorText = (body) => {
  const text = typeof body?.error === 'string' ? body.error : body?.error?.message
  return text && t(text)
}

export function useApi(path) {
  const [state, setState] = useState({ path, loading: true })

  useEffect(() => {
    const controller = new AbortController()
    setState({ path, loading: true })
    request(path, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null)
        if (!response.ok || !body) {
          throw new Error(errorText(body) ?? 'The catalog is unavailable.')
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
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('This photo is too big. Please choose one that is 2 MB or smaller.')
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG or WebP photo.')
  }
  const response = await request('/books/covers', {
    method: 'POST',
    headers: { 'Content-Type': file.type },
    body: file,
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(errorText(result) ?? 'Upload failed.')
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
    throw new Error(fields?.length ? fields.join('; ') : (errorText(result) ?? error?.message ?? 'Request failed.'))
  }
  return result
}
