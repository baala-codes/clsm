import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

type AuthScreenProps = {
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

export function AuthScreen({ theme, onToggleTheme }: AuthScreenProps) {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Use a password with at least 6 characters.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'signin') {
        await signIn(email, password)
      } else {
        const { needsConfirmation } = await signUp(email, password)
        if (needsConfirmation) {
          setMode('signin')
          setPassword('')
          setNotice('Account created. Confirm your email, then sign in.')
        }
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  function switchMode() {
    setMode((current) => (current === 'signin' ? 'signup' : 'signin'))
    setError(null)
    setNotice(null)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,var(--accent-soft),transparent_62%)] opacity-70"
      />
      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-5 pb-14">
        <div className="animate-rise w-full max-w-[380px]">
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-accent-ink">Private library</p>
          <h1 className="mt-3 font-serif text-[2.85rem] leading-[1.04] tracking-[-0.01em] text-ink sm:text-5xl">
            Words worth keeping.
          </h1>
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
            A quiet place for quotes, film lines and passing thoughts — in any language.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-3">
            <label className="block">
              <span className="sr-only">Email</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                required
                className="field h-11"
              />
            </label>
            <label className="block">
              <span className="sr-only">Password</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                required
                className="field h-11"
              />
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-danger/20 bg-danger-soft px-3 py-2 text-[12px] leading-snug text-danger">
                {error}
              </p>
            )}
            {notice && (
              <p className="rounded-lg border border-line bg-surface px-3 py-2 text-[12px] leading-snug text-ink-soft">
                {notice}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn-primary h-11 w-full text-[13.5px]">
              {busy ? <Loader2 size={15} className="animate-spin" /> : null}
              {busy ? 'One moment…' : mode === 'signin' ? 'Enter the vault' : 'Create the account'}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={switchMode}
              className="text-[12px] text-muted transition-colors hover:text-ink"
            >
              {mode === 'signin' ? 'First time? Create the owner account' : 'Back to sign in'}
            </button>
            <span className="text-[10.5px] uppercase tracking-[0.16em] text-muted/60">Single owner</span>
          </div>

          {mode === 'signup' && (
            <p className="mt-4 rounded-lg border border-line bg-surface/70 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
              Use this once to create your account, then disable new sign-ups in Supabase → Authentication → Providers →
              Email.
            </p>
          )}
        </div>
      </main>

      <footer className="relative z-10 px-5 pb-6 text-center text-[9.5px] uppercase tracking-[0.24em] text-muted/70">
        Colosseum · Your words stay yours
      </footer>
    </div>
  )
}
