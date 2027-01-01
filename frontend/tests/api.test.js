import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'

import { send, uploadCover } from '../src/api.js'
import { statusLabel } from '../src/orderStatus.js'
import { getUser, login, logout, saveUser } from '../src/session.js'

const store = new Map()
globalThis.sessionStorage = {
  getItem: (k) => store.get(k) ?? null,
  setItem: (k, v) => store.set(k, v),
  removeItem: (k) => store.delete(k),
}

let calls
function answer(status, body) {
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options })
    return Response.json(body, { status })
  }
}

beforeEach(() => {
  calls = []
  store.clear()
})

test('shows gateway errors sent as plain text', async () => {
  answer(401, { error: 'Wrong email or password' })
  await assert.rejects(send('POST', '/auth/login', {}), { message: 'Wrong email or password' })
})

test('shows catalog errors and names the wrong field', async () => {
  answer(409, { error: { message: 'Not enough stock.' } })
  await assert.rejects(send('POST', '/orders'), { message: 'Not enough stock.' })
  answer(422, { error: { message: 'Invalid.', details: [{ location: ['body', 'price'], message: 'Too low' }] } })
  await assert.rejects(send('POST', '/books', {}), { message: 'price: Too low' })
})

test('sends the token with every request', async () => {
  login({ token: 'abc', user: { fullName: 'A' } })
  answer(200, {})
  await send('GET', '/users/me')
  assert.equal(calls[0].url, '/api/users/me')
  assert.equal(calls[0].options.headers.Authorization, 'Bearer abc')
})

test('refuses a large or unsupported cover before uploading', async () => {
  answer(201, {})
  const big = new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: 'image/png' })
  await assert.rejects(uploadCover(big), /too big/)
  await assert.rejects(uploadCover(new Blob(['x'], { type: 'image/gif' })), /JPEG, PNG or WebP/)
  assert.equal(calls.length, 0)
})

test('keeps the session up to date', () => {
  login({ token: 'abc', user: { fullName: 'A', role: 'CUSTOMER' } })
  saveUser({ fullName: 'B' })
  assert.deepEqual(getUser(), { fullName: 'B', role: 'CUSTOMER' })
  logout()
  assert.equal(getUser(), null)
})

test('writes order statuses in plain words', () => {
  assert.equal(statusLabel('PENDING_PAYMENT'), 'Pending payment')
})

test('explains a service that does not respond', async () => {
  globalThis.fetch = async () => {
    throw new DOMException('timed out', 'TimeoutError')
  }
  await assert.rejects(send('GET', '/cart'), /not responding/)
})
