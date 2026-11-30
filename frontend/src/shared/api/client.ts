const LOGIN_PATH = '/admin/login'

/**
 * Thin wrapper around fetch for the JSON API.
 * - 401 sends the browser to the login page.
 * - Non-2xx responses throw an Error carrying the server's `error` message.
 */
export async function request<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init)
  if (response.status === 401) {
    window.location.href = LOGIN_PATH
    throw new Error('Unauthorized')
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = Array.isArray(data.error)
      ? data.error.join('; ')
      : data.error || `Request failed (${response.status})`
    throw new Error(message)
  }

  return data as T
}

/** Sends `body` as JSON with the given method. */
export function sendJson<T>(method: 'POST' | 'PATCH' | 'PUT', url: string, body: unknown) {
  return request<T>(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
