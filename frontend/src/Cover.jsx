export default function Cover({ book }) {
  if (book.cover_url) {
    return <img className="cover" src={book.cover_url} alt={`Cover of ${book.title}`} />
  }
  return <div className="cover placeholder" aria-hidden="true">{book.title}</div>
}
