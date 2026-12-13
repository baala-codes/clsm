import { AuthProvider, useAuth } from './contexts/AuthContext'
import { useTheme } from './hooks/useTheme'
import { isConfigured } from './lib/supabase'
import { AuthScreen } from './components/AuthScreen'
import { Dashboard } from './components/Dashboard'
import { Logo } from './components/Logo'
import { SetupNotice } from './components/SetupNotice'
import { ToastProvider } from './components/Toast'

function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-canvas">
      <div className="animate-pulse">
        <Logo markOnly className="scale-125" />
      </div>
      <p className="text-[9.5px] uppercase tracking-[0.28em] text-muted">Opening the vault</p>
    </div>
  )
}

function Root() {
  const { session, loading } = useAuth()
  const { theme, toggle } = useTheme()

  if (!isConfigured) return <SetupNotice theme={theme} onToggleTheme={toggle} />
  if (loading) return <Splash />
  if (!session) return <AuthScreen theme={theme} onToggleTheme={toggle} />
  return <Dashboard />
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </ToastProvider>
  )
}
