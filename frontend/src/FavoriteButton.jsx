import { useFavorites } from './favorites.js'

export default function FavoriteButton({ id }) {
  const [ids, toggle] = useFavorites()
  const saved = ids.includes(id)
  return (
    <button className="quiet" aria-pressed={saved} onClick={() => toggle(id)}>
      {saved ? 'Remove from favorites' : 'Add to favorites'}
    </button>
  )
}
