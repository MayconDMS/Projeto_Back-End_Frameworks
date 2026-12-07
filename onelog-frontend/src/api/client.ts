export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${apiBaseUrl}${normalizedPath}`, {
    ...init,
    headers,
    credentials: 'include',
  })
  const payload = (await response.json()) as {
    error?: { code?: string; message?: string }
  } & T

  if (!response.ok) {
    throw new ApiError(
      payload.error?.message ?? 'A solicitação não foi concluída.',
      response.status,
      payload.error?.code ?? 'request_failed',
    )
  }

  return payload
}
