import { FormEvent, useEffect, useId, useRef, useState } from 'react'

type View = 'login' | 'register'
type AnimationPhase = 'logo' | 'identity' | 'open'

function BrandMark() {
  return (
    <img
      src="/stockline-elephant.png"
      alt=""
      aria-hidden="true"
      className="size-11 shrink-0 rounded-md object-cover"
    />
  )
}

function EyeIcon({ hidden }: { hidden: boolean }) {
  return hidden ? (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5">
      <path d="m3 3 18 18M10.6 10.7a2 2 0 0 0 2.7 2.7M9.9 4.5A10.8 10.8 0 0 1 12 4.3c5.8 0 9.3 7.7 9.3 7.7a17 17 0 0 1-2.6 3.5M6.6 6.6A17 17 0 0 0 2.7 12s3.5 7.7 9.3 7.7c1.4 0 2.6-.4 3.7-1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5">
      <path d="M2.7 12s3.5-7.7 9.3-7.7 9.3 7.7 9.3 7.7-3.5 7.7-9.3 7.7S2.7 12 2.7 12Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.8" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  )
}

function LiquidButton({
  children,
  type = 'button',
}: {
  children: string
  type?: 'button' | 'submit'
}) {
  const rawId = useId()
  const id = `liquid-${rawId.replace(/[^a-zA-Z0-9-_]/g, '')}`
  const buttonRef = useRef<HTMLButtonElement>(null)
  const fillRef = useRef<SVGEllipseElement>(null)
  const clipRef = useRef<SVGEllipseElement>(null)
  const animationRef = useRef(0)
  const shape = useRef({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    radius: 0,
    targetRadius: 0,
  })

  const renderShape = () => {
    const { x, y, radius } = shape.current
    for (const ellipse of [fillRef.current, clipRef.current]) {
      ellipse?.setAttribute('cx', String(x))
      ellipse?.setAttribute('cy', String(y))
      ellipse?.setAttribute('rx', String(radius))
      ellipse?.setAttribute('ry', String(radius))
    }
  }

  const animateShape = () => {
    if (animationRef.current) return

    const tick = () => {
      const current = shape.current
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const easing = reducedMotion ? 1 : 0.22
      current.x += (current.targetX - current.x) * easing
      current.y += (current.targetY - current.y) * easing
      current.radius += (current.targetRadius - current.radius) * easing

      if (
        Math.abs(current.targetX - current.x) < 0.1 &&
        Math.abs(current.targetY - current.y) < 0.1 &&
        Math.abs(current.targetRadius - current.radius) < 0.1
      ) {
        current.x = current.targetX
        current.y = current.targetY
        current.radius = current.targetRadius
        renderShape()
        animationRef.current = 0
        return
      }

      renderShape()
      animationRef.current = window.requestAnimationFrame(tick)
    }

    animationRef.current = window.requestAnimationFrame(tick)
  }

  const updatePointer = (event: React.PointerEvent<HTMLButtonElement>, entering = false) => {
    if (event.pointerType === 'touch') return

    const button = buttonRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const width = button.clientWidth
    const height = button.clientHeight
    const x = Math.max(0, Math.min(width, ((event.clientX - rect.left) * width) / rect.width))
    const y = Math.max(0, Math.min(height, ((event.clientY - rect.top) * height) / rect.height))
    const radius = Math.max(
      Math.hypot(x, y),
      Math.hypot(width - x, y),
      Math.hypot(x, height - y),
      Math.hypot(width - x, height - y),
    ) * 1.08

    shape.current.targetX = x
    shape.current.targetY = y
    if (entering) {
      shape.current.radius = 0
      renderShape()
    }
    shape.current.targetRadius = radius
    animateShape()
  }

  useEffect(
    () => () => {
      if (animationRef.current) window.cancelAnimationFrame(animationRef.current)
    },
    [],
  )

  return (
    <button
      ref={buttonRef}
      type={type}
      className="liquid-button"
      onPointerEnter={(event) => updatePointer(event, true)}
      onPointerMove={(event) => updatePointer(event)}
      onPointerLeave={() => {
        shape.current.targetRadius = 0
        animateShape()
      }}
    >
      <svg className="liquid-button__svg" aria-hidden="true" focusable="false">
        <defs>
          <filter
            id={`${id}-filter`}
            x="-35%"
            y="-45%"
            width="170%"
            height="190%"
            colorInterpolationFilters="sRGB"
          >
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.035 0.08"
              numOctaves="2"
              seed="8"
              result="liquid-noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="liquid-noise"
              scale="5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
          <clipPath id={`${id}-clip`} clipPathUnits="userSpaceOnUse">
            <ellipse ref={clipRef} cx="0" cy="0" rx="0" ry="0" />
          </clipPath>
        </defs>
        <ellipse
          ref={fillRef}
          className="liquid-button__fill"
          filter={`url(#${id}-filter)`}
          cx="0"
          cy="0"
          rx="0"
          ry="0"
        />
      </svg>
      <span className="liquid-button__label">{children}</span>
      <span
        className="liquid-button__inverted"
        data-liquid-text={children}
        aria-hidden="true"
        style={{ clipPath: `url(#${id}-clip)`, WebkitClipPath: `url(#${id}-clip)` }}
      />
    </button>
  )
}

function PasswordField({
  id,
  label,
  placeholder,
}: {
  id: string
  label: string
  placeholder: string
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-[#38343A]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={id === 'password' ? 'current-password' : 'new-password'}
          required
          className="field-input pr-12"
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-[#777178] transition-colors hover:text-[#63A375] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#63A375]"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        >
          <EyeIcon hidden={!visible} />
        </button>
      </div>
    </div>
  )
}

function AuthHeader({ view }: { view: View }) {
  return (
    <header className="mb-8">
      <p className="mb-3 text-xs font-semibold tracking-[0.14em] text-[#4F8760] uppercase">
        {view === 'login' ? 'Acesso ao sistema' : 'Novo acesso'}
      </p>
      <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.03em] text-[#242125]">
        {view === 'login' ? 'Bem-vindo de volta' : 'Crie sua conta'}
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-6 text-[#6D676E]">
        {view === 'login'
          ? 'Entre com suas credenciais para acessar a operação.'
          : 'Preencha seus dados para solicitar acesso ao OneLog.'}
      </p>
    </header>
  )
}

function LoginForm({ onChangeView }: { onChangeView: () => void }) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => event.preventDefault()

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-[#38343A]">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="nome@empresa.com.br"
          required
          className="field-input"
        />
      </div>
      <PasswordField id="password" label="Senha" placeholder="Digite sua senha" />
      <div className="flex items-center justify-between gap-4 py-0.5 text-sm">
        <label className="flex cursor-pointer items-center gap-2.5 text-[#554F56]">
          <input type="checkbox" name="remember" className="auth-checkbox" />
          Lembrar de mim
        </label>
        <button type="button" className="font-medium text-[#4F8760] underline-offset-4 hover:underline">
          Esqueci minha senha
        </button>
      </div>
      <LiquidButton type="submit">
        Entrar
      </LiquidButton>
      <p className="pt-1 text-center text-sm text-[#6D676E]">
        Ainda não possui acesso?{' '}
        <button type="button" onClick={onChangeView} className="font-semibold text-[#4F8760] underline-offset-4 hover:underline">
          Criar uma conta
        </button>
      </p>
    </form>
  )
}

function RegisterForm({ onChangeView }: { onChangeView: () => void }) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => event.preventDefault()

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="full-name" className="mb-2 block text-sm font-medium text-[#38343A]">
          Nome completo
        </label>
        <input id="full-name" name="full-name" type="text" autoComplete="name" placeholder="Seu nome completo" required className="field-input" />
      </div>
      <div>
        <label htmlFor="register-email" className="mb-2 block text-sm font-medium text-[#38343A]">
          E-mail corporativo
        </label>
        <input id="register-email" name="email" type="email" autoComplete="email" placeholder="nome@empresa.com.br" required className="field-input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField id="new-password" label="Senha" placeholder="Mínimo 8 caracteres" />
        <PasswordField id="confirm-password" label="Confirmar senha" placeholder="Repita a senha" />
      </div>
      <label className="flex cursor-pointer items-start gap-3 py-1 text-sm leading-5 text-[#554F56]">
        <input type="checkbox" name="terms" required className="auth-checkbox mt-0.5" />
        <span>
          Li e aceito os{' '}
          <button type="button" className="font-medium text-[#4F8760] underline underline-offset-3">
            termos de uso
          </button>{' '}
          e a política de privacidade.
        </span>
      </label>
      <LiquidButton type="submit">
        Criar conta
      </LiquidButton>
      <p className="pt-1 text-center text-sm text-[#6D676E]">
        Já possui uma conta?{' '}
        <button type="button" onClick={onChangeView} className="font-semibold text-[#4F8760] underline-offset-4 hover:underline">
          Retornar ao login
        </button>
      </p>
    </form>
  )
}

export default function App() {
  const [view, setView] = useState<View>('login')
  const [animationPhase, setAnimationPhase] = useState<AnimationPhase>(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    return prefersReducedMotion ? 'open' : 'logo'
  })

  useEffect(() => {
    if (animationPhase === 'open') return

    const identityTimer = window.setTimeout(() => setAnimationPhase('identity'), 1000)
    const openingTimer = window.setTimeout(() => setAnimationPhase('open'), 3000)

    return () => {
      window.clearTimeout(identityTimer)
      window.clearTimeout(openingTimer)
    }
  }, [])

  const isOpen = animationPhase === 'open'

  return (
    <main className="min-h-screen bg-[#63A375] text-[#242125]">
      <div className={`auth-shell phase-${animationPhase} ${isOpen ? 'is-open' : ''}`}>
        <aside className="identity-panel px-8 py-8 text-white sm:px-12 sm:py-10 xl:px-16 xl:py-12">
          <div className="opening-logo" aria-hidden="true">
            <img src="/stockline-elephant.png" alt="" />
          </div>

          <div className="identity-reveal identity-reveal-top">
            <p className="text-lg font-semibold tracking-[-0.02em]">OneLog</p>
            <p className="text-xs tracking-[0.08em] text-[#E8DDE3] uppercase">Gestão logística</p>
          </div>

          <div className="identity-main identity-reveal identity-reveal-main w-full max-w-md">
            <img
              src="/stockline-elephant.png"
              alt="Elefante geométrico, símbolo do OneLog"
              className="-ml-5 mb-4 w-36 mix-blend-normal"
            />
            <div className="mb-7 h-px w-12 bg-[#EDC79B]" />
            <h2 className="text-4xl leading-[1.16] font-semibold tracking-[-0.035em] xl:text-[2.65rem]">
              Controle de estoque com precisão operacional.
            </h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-[#E8DDE3]">
              Uma plataforma central para acompanhar inventário, movimentações e rotinas logísticas.
            </p>

            <div className="mt-10 border-y border-white/15">
              {[
                ['01', 'Visibilidade do inventário'],
                ['02', 'Rastreabilidade de movimentações'],
                ['03', 'Operação centralizada'],
              ].map(([number, label]) => (
                <div key={number} className="flex items-center gap-5 border-b border-white/15 py-4 last:border-b-0">
                  <span className="font-mono text-xs text-[#EDC79B]">{number}</span>
                  <span className="text-sm font-medium text-white/90">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="identity-reveal identity-reveal-footer text-xs text-white/55">
            Ambiente seguro · OneLog ERP v2.4
          </p>
        </aside>

        <section
          className="auth-panel bg-[#F5F3F1]"
          aria-hidden={!isOpen}
          inert={!isOpen}
        >
          <div className="flex items-center justify-between border-b border-[#DED9D5] bg-white px-6 py-5 lg:hidden">
            <div className="flex items-center gap-3">
              <BrandMark />
              <div>
                <p className="font-semibold">OneLog</p>
                <p className="text-[10px] tracking-[0.08em] text-[#777178] uppercase">Gestão logística</p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#63A375]">Ambiente seguro</span>
          </div>

          <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-16">
            <div className={`w-full ${view === 'register' ? 'max-w-[620px]' : 'max-w-[460px]'}`}>
              <div className="mb-9 flex border-b border-[#D9D4D1]" role="tablist" aria-label="Autenticação">
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'login'}
                  onClick={() => setView('login')}
                  className={`relative px-1 pb-3.5 pr-7 text-sm font-semibold transition-colors ${view === 'login' ? 'text-[#4F8760]' : 'text-[#8B858C] hover:text-[#554F56]'}`}
                >
                  Login
                  {view === 'login' && <span className="absolute right-7 bottom-[-1px] left-1 h-0.5 bg-[#63A375]" />}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={view === 'register'}
                  onClick={() => setView('register')}
                  className={`relative px-1 pb-3.5 text-sm font-semibold transition-colors ${view === 'register' ? 'text-[#4F8760]' : 'text-[#8B858C] hover:text-[#554F56]'}`}
                >
                  Criar conta
                  {view === 'register' && <span className="absolute right-0 bottom-[-1px] left-1 h-0.5 bg-[#63A375]" />}
                </button>
              </div>

              <AuthHeader view={view} />
              {view === 'login' ? (
                <LoginForm onChangeView={() => setView('register')} />
              ) : (
                <RegisterForm onChangeView={() => setView('login')} />
              )}
            </div>
          </div>

          <footer className="flex items-center justify-between px-6 py-5 text-xs text-[#817B82] sm:px-10 lg:px-12">
            <span>© 2025 OneLog Tecnologia</span>
            <span>Suporte operacional</span>
          </footer>
        </section>
      </div>
    </main>
  )
}
