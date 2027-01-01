import { t } from './i18n.js'
import { useState } from 'react'
import { Link } from 'react-router'
import { send, useApi } from './api.js'
import { getUser } from './session.js'

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)

export default function Reviews({ bookId }) {
  const [version, setVersion] = useState(0)
  const [message, setMessage] = useState('')
  const { data, error } = useApi(`/books/${bookId}/reviews?v=${version}`)
  const user = getUser()

  async function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    try {
      await send('POST', `/books/${bookId}/reviews`, {
        author_name: user.fullName.slice(0, 60),
        rating: Number(values.get('rating')),
        comment: values.get('comment'),
      })
      form.reset()
      setMessage('')
      setVersion(version + 1)
    } catch (e) {
      setMessage(e.message)
    }
  }

  return (
    <section className="reviews">
      <h2>{t('Reviews')}</h2>
      {user ? (
        <form onSubmit={submit} className="stack">
          <label>{t('Rating')}
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}
            </select>
          </label>
          <label>{t('Your review')}<textarea name="comment" required minLength={3} maxLength={1000} rows="3" /></label>
          {message && <p role="alert">{message}</p>}
          <button>{t('Post review')}</button>
        </form>
      ) : <p><Link to="/login">{t('Log in')}</Link> {t('to write a review.')}</p>}
      {error && <p role="alert">{error}</p>}
      {data?.length === 0 && <p>{t('No reviews yet.')}</p>}
      {data?.map((review) => (
        <article key={review.id}>
          <p><strong>{review.author_name}</strong> <span aria-label={t('{x} out of 5', review.rating)}>{stars(review.rating)}</span></p>
          <p>{review.comment}</p>
        </article>
      ))}
    </section>
  )
}
