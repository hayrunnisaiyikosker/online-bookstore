import { Link } from 'react-router'
import Cover from './Cover.jsx'
import FavoriteButton from './FavoriteButton.jsx'
import { t } from './i18n.js'
import { price } from './format.js'

export default function BookCard({ book }) {
  return (
    <li className="card">
      <Link to={`/books/${book.id}`}>
        <Cover book={book} />
        <h2>{book.title}</h2>
      </Link>
      <p>{book.authors.map((a) => a.name).join(', ')}</p>
      <p>{price(book.price)}{!book.in_stock && ` · ${t('Out of stock')}`}</p>
      <FavoriteButton id={book.id} compact />
    </li>
  )
}
