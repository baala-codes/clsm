import { ArrowUpRight } from 'lucide-react'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export function SetupNotice({ theme, onToggleTheme }: { theme: 'light' | 'dark'; onToggleTheme: () => void }) {
  return (
    <div className="relative flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="animate-rise w-full max-w-lg">
          <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-accent-ink">Almost there</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-[2.8rem]">Connect your vault.</h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
            COLOSSEUM runs on Supabase. Add your project credentials, run the schema, and the library is ready.
          </p>

          <ol className="mt-7 space-y-4 text-[13px] leading-relaxed text-ink-soft">
            <li className="flex gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line text-[10px] text-muted">
                1
              </span>
              <span>
                Create a project at{' '}
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-accent-ink underline decoration-line-strong underline-offset-2 hover:decoration-accent"
                >
                  supabase.com/dashboard
                  <ArrowUpRight size={12} />
                </a>
              </span>
            </li>
            <li className="flex gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line text-[10px] text-muted">
                2
              </span>
              <span>Run <code className="rounded bg-surface-2 px-1 py-0.5 text-[11.5px]">supabase/schema.sql</code> in the SQL editor.</span>
            </li>
            <li className="flex gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line text-[10px] text-muted">
                3
              </span>
              <span>Create a <code className="rounded bg-surface-2 px-1 py-0.5 text-[11.5px]">.env.local</code> with:</span>
            </li>
          </ol>

          <pre className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface p-4 text-[11.5px] leading-relaxed text-ink-soft">
            <code>{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key`}</code>
          </pre>

          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            Only the public anon key belongs in the browser. Row Level Security keeps every quote tied to its owner.
            Restart the dev server after saving the file.
          </p>
        </div>
      </main>
    </div>
  )
}
