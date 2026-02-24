const BASE = ''

async function request(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  })
  if (!res.ok) {
    const err = new Error(res.statusText)
    err.status = res.status
    err.body = await res.json().catch(() => ({}))
    throw err
  }
  return res.json().catch(() => ({}))
}

export const api = {
  login({ email, password }) {
    return request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  createUser({ displayName, email, password }) {
    return request('/api/users', {
      method: 'POST',
      body: JSON.stringify({ displayName, email, password }),
    })
  },
  getRooms() {
    return request('/api/rooms')
  },
  createRoom(body) {
    return request('/api/rooms', { method: 'POST', body: JSON.stringify(body) })
  },
  getRoom(roomId) {
    return request(`/api/rooms/${roomId}`)
  },
  getMessages(roomId, { limit = 50, before } = {}) {
    const q = new URLSearchParams()
    if (limit) q.set('limit', limit)
    if (before) q.set('before', before)
    return request(`/api/rooms/${roomId}/messages?${q}`)
  },
  sendMessage(body) {
    return request('/api/messages', { method: 'POST', body: JSON.stringify(body) })
  },
  getPreview(url) {
    const q = new URLSearchParams({ url })
    return request(`/api/preview?${q}`)
  },
}
