import { useSyncExternalStore } from 'react'

// Kept in this browser only; no service stores favorites yet.
const KEY = 'booknest.favorites'
const listeners = new Set()

function raw() {
  try {
    return localStorage.getItem(KEY) ?? '[]'
  } catch {
    return '[]'
  }
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useFavorites() {
  const ids = JSON.parse(useSyncExternalStore(subscribe, raw))
  function toggle(id) {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    localStorage.setItem(KEY, JSON.stringify(next))
    listeners.forEach((listener) => listener())
  }
  return [ids, toggle]
}
