import { FormEvent, useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import oneLogIcon from '../assets/onelog-elephant.png'
import { useAuth } from './AuthContext'

function SessionLoading() {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-live="polite">
        <span className="auth-brand"><img src={oneLogIcon} alt="" /> OneLog</span>
        <p>Verificando sua sessão...</p>
      </section>
    </main>
  )
}

export function HomeRedirect() {
  const { user, status, error, refresh } = useAuth()
  if (status === 'loading') return <SessionLoading />
  if (status === 'error') {
    return <AuthUnavailable message={error} retry={() => void refresh()} />
  }
  return <Navigate to={user ? '/estoque' : '/login'} replace />
}

export function ProtectedStock({ children }: { children: React.ReactNode }) {
  const { user, status, error, refresh } = useAuth()
  if (status === 'loading') return <SessionLoading />
  if (status === 'error') {
    return <AuthUnavailable message={error} retry={() => void refresh()} />
  }
  if (!user) return <Navigate to="/login" replace />
  return children
}

export function PublicAuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, status, error, refresh, login, register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [organizationName, setOrganizationName] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const isRegister = mode === 'register'

  useEffect(() => {
    if (status === 'ready' && user) navigate('/estoque', { replace: true })
  }, [navigate, status, user])

  if (status === 'loading') return <SessionLoading />
  if (status === 'error') return <AuthUnavailable message={error} retry={() => void refresh()} />
  if (user) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      if (isRegister) {
        await register({ name, email, password, organizationName })
      } else {
        await login(email, password)
      }
      navigate('/estoque', { replace: true })
    } catch (reason) {
      setFormError(reason instanceof Error ? reason.message : 'Não foi possível concluir a solicitação.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="auth-brand" to="/"><img src={oneLogIcon} alt="" /> OneLog</Link>
        <span className="auth-eyebrow">GESTÃO LOGÍSTICA</span>
        <h1>{isRegister ? 'Crie sua conta' : 'Bem-vindo de volta'}</h1>
        <p className="auth-intro">
          {isRegister
            ? 'Cadastre seus dados e crie a organização para começar.'
            : 'Entre para acessar o estoque da sua organização.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label>
                Nome completo
                <input autoComplete="name" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label>
                Nome da organização
                <input maxLength={120} required value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} />
              </label>
            </>
          )}
          <label>
            E-mail
            <input autoComplete="email" maxLength={254} required type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Senha
            <input
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              minLength={isRegister ? 8 : undefined}
              maxLength={256}
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {isRegister && <small>A senha deve ter pelo menos 8 caracteres.</small>}
          </label>
          {formError && <p className="auth-error" role="alert">{formError}</p>}
          <button className="auth-submit" disabled={submitting} type="submit">
            {submitting ? 'Aguarde...' : isRegister ? 'Criar conta e organização' : 'Entrar'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}{' '}
          <Link to={isRegister ? '/login' : '/cadastro'}>{isRegister ? 'Entrar' : 'Criar conta'}</Link>
        </p>
        {isRegister && <p className="auth-role-note">Quem cria a organização recebe o perfil Administrador.</p>}
      </section>
      <aside className="auth-aside">
        <div>
          <span>ONELOG ERP</span>
          <h2>Seu estoque, organizado em um só lugar.</h2>
          <p>Acompanhe produtos e operações da sua organização com clareza.</p>
        </div>
        <small>Plataforma de gestão logística</small>
      </aside>
    </main>
  )
}

function AuthUnavailable({ message, retry }: { message: string | null; retry: () => void }) {
  return (
    <main className="auth-page">
      <section className="auth-card" role="alert">
        <span className="auth-brand"><img src={oneLogIcon} alt="" /> OneLog</span>
        <h1>Não foi possível conectar</h1>
        <p className="auth-intro">{message ?? 'Verifique se o backend está em execução e tente novamente.'}</p>
        <button className="auth-submit" onClick={retry} type="button">Tentar novamente</button>
      </section>
    </main>
  )
}
