import { t } from './i18n.js'
import { useState } from 'react'
import { Link } from 'react-router'
import { send } from './api.js'
import Icon from './Icon.jsx'
import { getUser } from './session.js'

export default function AddToCart({ book }) {
  const [message, setMessage] = useState('')

  // Only customers can buy; the gateway refuses administrators.
  if (!book.in_stock || getUser()?.role === 'ADMIN') return null
  if (!getUser()) return <p><Link to="/login">{t('Log in to buy this book')}</Link></p>

  async function add() {
    try {
      await send('POST', '/cart/items', { book_id: book.id, quantity: 1 })
      setMessage(t('Added to your cart.'))
    } catch (e) {
      setMessage(e.message)
    }
  }

  return (
    <p>
      <button onClick={add}><Icon name="cart" /> {t('Add to cart')}</button> <span role="status">{message}</span>
    </p>
  )
}
