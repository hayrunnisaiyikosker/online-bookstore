import { t } from './i18n.js'
// Provisional values until the Order Service shares its list.
export const STATUSES = ['PENDING_PAYMENT', 'PAID', 'PAYMENT_FAILED', 'SHIPPED', 'CANCELLED']

export const statusLabel = (status) => t(words(status))

const words = (status) =>
  String(status).toLowerCase().replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase())
