const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')

export async function apiRequest(path: string, init?: RequestInit): Promise<Response> {
  if (!apiBaseUrl) {
    throw new Error('Configure VITE_API_BASE_URL before making API requests.')
  }

  const url = new URL(path.replace(/^\/+/, ''), `${apiBaseUrl}/`)
  const response = await fetch(url, init)

  if (!response.ok) {
    throw new Error(`API request failed (${response.status} ${response.statusText}).`)
  }

  return response
}
