// Recently viewed books, kept in this browser only.
const KEY = 'booknest.recent'

export function recentBooks() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function remember({ id, title, authors, cover_url }) {
  const list = [{ id, title, authors, cover_url }, ...recentBooks().filter((b) => b.id !== id)]
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 8)))
  } catch {
    // Storage can be blocked; the list is only a convenience.
  }
}
