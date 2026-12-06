import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { apiRequest } from '../api/client'

export type AuthUser = {
  id: number
  name: string
  email: string
  role: 'admin' | 'viewer'
  organization: { id: number; name: string }
}

type AuthResponse = {
  user: AuthUser | null
  csrfToken: string
}

type RegisterInput = {
  name: string
  email: string
  password: string
  organizationName: string
}

type AuthContextValue = {
  user: AuthUser | null
  status: 'loading' | 'ready' | 'error'
  error: string | null
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [csrfToken, setCsrfToken] = useState<string | null>(null)
  const [status, setStatus] = useState<AuthContextValue['status']>('loading')
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)
    try {
      const session = await apiRequest<AuthResponse>('/api/auth/me')
      setUser(session.user)
      setCsrfToken(session.csrfToken)
      setStatus('ready')
    } catch (reason) {
      setUser(null)
      setCsrfToken(null)
      setError(reason instanceof Error ? reason.message : 'Não foi possível verificar a sessão.')
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const authenticate = useCallback(async (path: string, body: object) => {
    if (!csrfToken) {
      throw new Error('O token de segurança não está disponível. Tente novamente.')
    }
    const result = await apiRequest<AuthResponse>(path, {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      body: JSON.stringify(body),
    })
    setUser(result.user)
    setCsrfToken(result.csrfToken)
  }, [csrfToken])

  const login = useCallback(
    (email: string, password: string) => authenticate('/api/auth/login', { email, password }),
    [authenticate],
  )

  const register = useCallback(
    (input: RegisterInput) => authenticate('/api/auth/register', input),
    [authenticate],
  )

  const logout = useCallback(async () => {
    if (!csrfToken) {
      throw new Error('O token de segurança não está disponível. Atualize a página e tente novamente.')
    }
    const result = await apiRequest<{ ok: boolean; csrfToken: string }>('/api/auth/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    })
    setUser(null)
    setCsrfToken(result.csrfToken)
  }, [csrfToken])

  const value = useMemo(
    () => ({ user, status, error, refresh, login, register, logout }),
    [user, status, error, refresh, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider.')
  }
  return context
}
