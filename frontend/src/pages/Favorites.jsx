import { Link } from 'react-router'
import { useApi } from '../api.js'
import BookCard from '../BookCard.jsx'
import FavoriteButton from '../FavoriteButton.jsx'
import { useFavorites } from '../favorites.js'

function Favorite({ id }) {
  const { data, error } = useApi(`/books/${id}`)
  if (error) return <li><p>{error}</p><FavoriteButton id={id} /></li>
  return data ? <BookCard book={data} /> : <li>Loading…</li>
}

export default function Favorites() {
  const [ids] = useFavorites()
  return (
    <>
      <h1>Favorites</h1>
      {ids.length === 0 && <p>No favorites yet. <Link to="/books">Browse books</Link></p>}
      <ul className="grid">{ids.map((id) => <Favorite key={id} id={id} />)}</ul>
    </>
  )
}
