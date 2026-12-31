import { t } from './i18n.js'
import { useFavorites } from './favorites.js'
import Icon from './Icon.jsx'

export default function FavoriteButton({ id, compact }) {
  const [ids, toggle] = useFavorites()
  const saved = ids.includes(id)
  const label = saved ? t('Remove from favorites') : t('Add to favorites')
  return (
    <button className={compact ? 'heart' : 'quiet'} title={label}
      aria-label={compact ? label : undefined} onClick={() => toggle(id)}>
      <Icon name="heart" filled={saved} />
      {!compact && <span>{label}</span>}
    </button>
  )
}
