async function request(path = '', method = 'GET', body) {
  let res
  try {
    res = await fetch(`/api/leads${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok || data === null) {
    throw new Error(data?.error || 'The server request failed. Check the server terminal.')
  }
  return data
}

export const api = {
  list: () => request(),
  create: (lead) => request('', 'POST', lead),
  update: (id, lead) => request(`/${encodeURIComponent(id)}`, 'PUT', lead),
  remove: (id) => request(`/${encodeURIComponent(id)}`, 'DELETE'),
}
