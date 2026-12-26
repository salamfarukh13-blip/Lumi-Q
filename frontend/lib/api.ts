
const configuredURL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const API_BASE = configuredURL.replace(/\/+$/, '')

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    }
  })

  const result = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      result.detail || `API request failed (${response.status})`
    )
  }

  return result as T
}
