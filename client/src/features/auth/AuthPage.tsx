import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Mail, Lock, User, Eye, EyeOff, AlertTriangle, LogIn, UserPlus, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { apiEnabled } from '@/lib/api/client'
import { register, login } from '@/lib/api/authApi'
import { ApiError, ApiNetworkError } from '@/lib/api/client'
import { useAuthSuccess } from '@/lib/auth/useAuthSuccess'
import { useSeo } from '@/lib/hooks/useSeo'
import { MigrationModal } from '@/features/settings/MigrationModal'
import { AuthLayout } from './components/AuthLayout'
import { AuthField } from './components/AuthField'
import { PasswordStrength, scorePassword } from './components/PasswordStrength'
import { RegistrationGrowth, computeGrowthStage } from './components/RegistrationGrowth'
import { useMascotAnimation, type MascotInputs } from './hooks/useMascotAnimation'

const REMEMBER_KEY = 'lifeos-remembered-email'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FocusField = MascotInputs['focusField']

/**
 * Standalone full-page /register and /login routes — an alternative entry point to
 * the same auth flow as the Settings modal (`AccountSection.tsx`'s "Log in or create
 * account" button), sharing its exact post-auth logic via `useAuthSuccess` so guest
 * data migration behaves identically either way.
 *
 * Mode is derived from the URL (not a prop) so switching between login/register is a
 * real navigation — Back/Forward work, and the same component instance survives the
 * switch so field values can be cleared deliberately rather than by an unmount.
 */
export function AuthPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const mode: 'login' | 'register' = location.pathname === '/register' ? 'register' : 'login'

  useSeo(
    mode === 'register'
      ? {
          title: 'Sign up free — Life OS 2027',
          description: 'Create your free Life OS 2027 account to sync habits, tasks and goals across every device.',
          path: '/register',
        }
      : {
          title: 'Log in — Life OS 2027',
          description: 'Log in to Life OS 2027 to pick up your habits, tasks, goals and progress right where you left off.',
          path: '/login',
        }
  )

  const isAuthenticated = useSessionStore((s) => s.isAuthenticated)
  const confirmGuestMode = useSessionStore((s) => s.confirmGuestMode)
  const { migration, clearMigration, handleAuthSuccess } = useAuthSuccess(() => navigate('/today'))

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [capsLockOn, setCapsLockOn] = useState(false)
  const [focusField, setFocusField] = useState<FocusField>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState<'login' | 'register' | null>(null)

  const [rememberedEmail, setRememberedEmail] = useState<string | null>(() => {
    try {
      return localStorage.getItem(REMEMBER_KEY)
    } catch {
      return null
    }
  })
  const [useAnotherAccount, setUseAnotherAccount] = useState(false)
  const showReturningUser = mode === 'login' && !!rememberedEmail && !useAnotherAccount

  // Switching routes clears password fields (never carried across login<->register)
  // and drops any stale error/success state from the previous form.
  const prevMode = useRef(mode)
  useEffect(() => {
    if (prevMode.current !== mode) {
      prevMode.current = mode
      setPassword('')
      setConfirmPassword('')
      setError(null)
      setSuccess(null)
    }
  }, [mode])

  const nameValid = name.trim().length > 0
  const emailValid = EMAIL_RE.test(email.trim())
  const passwordValid = password.length >= 8
  const confirmValid = mode === 'register' ? (confirmPassword.length === 0 ? null : confirmPassword === password && passwordValid) : null
  const strengthScore = scorePassword(password)
  const growthStage = computeGrowthStage({ nameValid, emailValid, passwordValid, confirmValid, success: success === 'register' })

  const { pose: mascotPose, bubble: mascotBubble } = useMascotAnimation({
    focusField,
    firstName: name,
    nameValid,
    emailValid,
    passwordValid,
    confirmValid,
    submitting: loading,
    formError: !!error,
    success,
  })

  // Already signed in (or this was a guest profile that just finished migrating) —
  // nothing left to do on this page.
  if (isAuthenticated && !migration) return <Navigate to="/today" replace />

  if (!apiEnabled) {
    return (
      <div className="min-h-screen grid place-items-center p-4" style={{ background: 'var(--color-bg)' }}>
        <Card className="max-w-[420px] w-full text-center">
          <p className="text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
            Cloud sync isn't configured for this build — accounts aren't available, but the app still works fully offline as a guest.
          </p>
          <Button className="mt-4" size="sm" onClick={() => { confirmGuestMode(); navigate('/today') }}>Continue as guest</Button>
        </Card>
      </div>
    )
  }

  function switchMode(next: 'login' | 'register') {
    setError(null)
    navigate(next === 'register' ? '/register' : '/login')
  }

  function onPasswordKeyEvent(e: React.KeyboardEvent<HTMLInputElement>) {
    if ('getModifierState' in e) setCapsLockOn(e.getModifierState('CapsLock'))
  }

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (loading) return
    setError(null)
    setLoading(true)
    const effectiveEmail = showReturningUser ? rememberedEmail! : email
    try {
      const user = mode === 'login' ? await login(effectiveEmail, password) : await register(effectiveEmail, password, name)

      try {
        if (rememberMe || showReturningUser) localStorage.setItem(REMEMBER_KEY, effectiveEmail)
        else localStorage.removeItem(REMEMBER_KEY)
      } catch {
        // localStorage can throw in private/locked-down contexts — remembering the
        // email is a convenience, never a requirement for auth to proceed.
      }

      setSuccess(mode)
      setPassword('')
      setConfirmPassword('')
      // Let the mascot's celebration play for a beat before the existing post-auth
      // flow (migration prompt or redirect) takes over.
      await new Promise((resolve) => setTimeout(resolve, 900))
      await handleAuthSuccess(user)
    } catch (err) {
      setSuccess(null)
      if (err instanceof ApiError) setError(err.message)
      else if (err instanceof ApiNetworkError) setError('The server is taking a while to respond (it may be waking up) — please try again in a moment.')
      else setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function forgetThisAccount() {
    try {
      localStorage.removeItem(REMEMBER_KEY)
    } catch {
      /* best-effort */
    }
    setRememberedEmail(null)
    setUseAnotherAccount(false)
  }

  const stage: 'login' | 'register' | 'celebrate' = success ? 'celebrate' : mode
  const headline = success === 'register'
    ? 'Your journey begins!'
    : success === 'login'
      ? 'Welcome back!'
      : mode === 'login'
        ? 'Welcome back.'
        : "Let's grow together."

  return (
    <>
      <AuthLayout
        stage={stage}
        headline={headline}
        mascotPose={mascotPose}
        mascotBubble={mascotBubble}
        onMascotHappy={() => undefined}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={showReturningUser ? 'returning' : mode}
            initial={{ opacity: 0, x: mode === 'register' ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: mode === 'register' ? -24 : 24 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            {showReturningUser ? (
              <ReturningUserForm
                email={rememberedEmail!}
                password={password}
                setPassword={setPassword}
                showPassword={showPassword}
                setShowPassword={setShowPassword}
                loading={loading}
                success={success === 'login'}
                error={error}
                capsLockOn={capsLockOn}
                onFocus={() => setFocusField('password')}
                onBlur={() => setFocusField(null)}
                onKeyEvent={onPasswordKeyEvent}
                onSubmit={submit}
                onUseAnother={() => { setUseAnotherAccount(true); setError(null) }}
                onForget={forgetThisAccount}
              />
            ) : mode === 'login' ? (
              <LoginForm
                email={email} setEmail={setEmail} emailValid={emailValid}
                password={password} setPassword={setPassword}
                showPassword={showPassword} setShowPassword={setShowPassword}
                rememberMe={rememberMe} setRememberMe={setRememberMe}
                capsLockOn={capsLockOn}
                loading={loading} success={success === 'login'} error={error}
                onFocusField={setFocusField}
                onPasswordKeyEvent={onPasswordKeyEvent}
                onSubmit={submit}
                onSwitchMode={() => switchMode('register')}
              />
            ) : (
              <RegisterForm
                name={name} setName={setName} nameValid={nameValid}
                email={email} setEmail={setEmail} emailValid={emailValid}
                password={password} setPassword={setPassword} passwordValid={passwordValid} strengthScore={strengthScore}
                confirmPassword={confirmPassword} setConfirmPassword={setConfirmPassword} confirmValid={confirmValid}
                showPassword={showPassword} setShowPassword={setShowPassword}
                showConfirmPassword={showConfirmPassword} setShowConfirmPassword={setShowConfirmPassword}
                capsLockOn={capsLockOn}
                growthStage={growthStage}
                loading={loading} success={success === 'register'} error={error}
                onFocusField={setFocusField}
                onPasswordKeyEvent={onPasswordKeyEvent}
                onSubmit={submit}
                onSwitchMode={() => switchMode('login')}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </AuthLayout>

      {migration && (
        <MigrationModal
          guestUserId={migration.guestUserId}
          summary={migration.summary}
          newUser={migration.newUser}
          onDone={() => {
            clearMigration()
            navigate('/today')
          }}
        />
      )}
    </>
  )
}

function DemoCta() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate('/demo')}
      className="w-full flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-[13px] transition-colors hover:bg-[var(--color-hover)]"
      style={{ borderColor: 'var(--color-border)', color: 'var(--color-text)' }}
    >
      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
      Explore Interactive Demo
    </button>
  )
}

function Divider() {
  return (
    <div className="flex items-center gap-3 my-1">
      <div className="h-px flex-1" style={{ background: 'var(--color-border)' }} />
      <span className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>or</span>
      <div className="h-px flex-1" style={{ background: 'var(--color-border)' }} />
    </div>
  )
}

function SubmitButton({ loading, success, disabled, children }: { loading: boolean; success: boolean; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Button type="submit" className="w-full group" size="lg" disabled={loading || success || disabled}>
      <AnimatePresence mode="wait" initial={false}>
        {success ? (
          <motion.span key="success" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" /> Success
          </motion.span>
        ) : loading ? (
          <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2">
            <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
            Please wait…
          </motion.span>
        ) : (
          <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5">
            {children}
            <motion.span className="inline-block" animate={{ x: [0, 3, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>→</motion.span>
          </motion.span>
        )}
      </AnimatePresence>
    </Button>
  )
}

function CapsLockWarning({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <p className="mt-1 text-[11px] flex items-center gap-1" style={{ color: 'var(--color-secondary)' }} aria-live="polite">
      <AlertTriangle className="h-3 w-3" /> Caps Lock is on
    </p>
  )
}

// ---------------------------------------------------------------------------

interface LoginFormProps {
  email: string; setEmail: (v: string) => void; emailValid: boolean
  password: string; setPassword: (v: string) => void
  showPassword: boolean; setShowPassword: (v: boolean) => void
  rememberMe: boolean; setRememberMe: (v: boolean) => void
  capsLockOn: boolean
  loading: boolean; success: boolean; error: string | null
  onFocusField: (f: FocusField) => void
  onPasswordKeyEvent: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onSubmit: (e?: React.FormEvent) => void
  onSwitchMode: () => void
}

function LoginForm(p: LoginFormProps) {
  return (
    <form onSubmit={p.onSubmit} className="space-y-4" noValidate>
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight" style={{ color: 'var(--color-text)' }}>Welcome back.</h1>
        <p className="mt-1.5 text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
          Your goals, habits and progress are waiting for you.
        </p>
      </div>

      <AuthField
        label="Email address"
        icon={Mail}
        type="email"
        value={p.email}
        onChange={(e) => p.setEmail(e.target.value)}
        onFocus={() => p.onFocusField('email')}
        onBlur={() => p.onFocusField(null)}
        valid={p.emailValid && p.email.length > 0}
        autoComplete="email"
        required
      />

      <div>
        <AuthField
          label="Password"
          icon={Lock}
          type={p.showPassword ? 'text' : 'password'}
          value={p.password}
          onChange={(e) => p.setPassword(e.target.value)}
          onFocus={() => p.onFocusField('password')}
          onBlur={() => p.onFocusField(null)}
          onKeyUp={p.onPasswordKeyEvent}
          onKeyDown={p.onPasswordKeyEvent}
          autoComplete="current-password"
          required
          rightSlot={
            <button type="button" onClick={() => p.setShowPassword(!p.showPassword)} aria-label={p.showPassword ? 'Hide password' : 'Show password'} style={{ color: 'var(--color-text-secondary)' }}>
              {p.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
        <CapsLockWarning show={p.capsLockOn} />
      </div>

      <label className="flex items-center gap-2 text-[12.5px] cursor-pointer" style={{ color: 'var(--color-text-secondary)' }}>
        <input type="checkbox" checked={p.rememberMe} onChange={(e) => p.setRememberMe(e.target.checked)} className="h-3.5 w-3.5 rounded" style={{ accentColor: 'var(--color-primary)' }} />
        Remember my email on this device
      </label>

      {p.error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[12.5px]" style={{ color: 'var(--color-danger)' }} role="alert" aria-live="assertive">
          {p.error}
        </motion.p>
      )}

      <SubmitButton loading={p.loading} success={p.success} disabled={!p.emailValid || p.password.length === 0}>
        <LogIn className="h-4 w-4" /> Log in
      </SubmitButton>

      <button type="button" onClick={p.onSwitchMode} className="w-full text-center text-[12.5px] underline-offset-2 hover:underline" style={{ color: 'var(--color-text-secondary)' }}>
        Don't have an account? Create one
      </button>

      <Divider />
      <DemoCta />
    </form>
  )
}

interface RegisterFormProps {
  name: string; setName: (v: string) => void; nameValid: boolean
  email: string; setEmail: (v: string) => void; emailValid: boolean
  password: string; setPassword: (v: string) => void; passwordValid: boolean; strengthScore: ReturnType<typeof scorePassword>
  confirmPassword: string; setConfirmPassword: (v: string) => void; confirmValid: boolean | null
  showPassword: boolean; setShowPassword: (v: boolean) => void
  showConfirmPassword: boolean; setShowConfirmPassword: (v: boolean) => void
  capsLockOn: boolean
  growthStage: ReturnType<typeof computeGrowthStage>
  loading: boolean; success: boolean; error: string | null
  onFocusField: (f: FocusField) => void
  onPasswordKeyEvent: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onSubmit: (e?: React.FormEvent) => void
  onSwitchMode: () => void
}

function RegisterForm(p: RegisterFormProps) {
  const canSubmit = p.nameValid && p.emailValid && p.passwordValid && p.confirmValid === true
  return (
    <form onSubmit={p.onSubmit} className="space-y-4" noValidate>
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight" style={{ color: 'var(--color-text)' }}>Let's grow together.</h1>
        <p className="mt-1.5 text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
          Create your personal workspace and make every day count.
        </p>
      </div>

      <RegistrationGrowth stage={p.growthStage} />

      <AuthField
        label="Full name"
        icon={User}
        value={p.name}
        onChange={(e) => p.setName(e.target.value)}
        onFocus={() => p.onFocusField('name')}
        onBlur={() => p.onFocusField(null)}
        valid={p.nameValid}
        autoComplete="name"
        required
      />

      <AuthField
        label="Email address"
        icon={Mail}
        type="email"
        value={p.email}
        onChange={(e) => p.setEmail(e.target.value)}
        onFocus={() => p.onFocusField('email')}
        onBlur={() => p.onFocusField(null)}
        valid={p.emailValid && p.email.length > 0}
        autoComplete="email"
        required
      />

      <div>
        <AuthField
          label="Password"
          icon={Lock}
          type={p.showPassword ? 'text' : 'password'}
          value={p.password}
          onChange={(e) => p.setPassword(e.target.value)}
          onFocus={() => p.onFocusField('password')}
          onBlur={() => p.onFocusField(null)}
          onKeyUp={p.onPasswordKeyEvent}
          onKeyDown={p.onPasswordKeyEvent}
          autoComplete="new-password"
          required
          rightSlot={
            <button type="button" onClick={() => p.setShowPassword(!p.showPassword)} aria-label={p.showPassword ? 'Hide password' : 'Show password'} style={{ color: 'var(--color-text-secondary)' }}>
              {p.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
        <PasswordStrength score={p.strengthScore} show={p.password.length > 0} />
        <CapsLockWarning show={p.capsLockOn} />
      </div>

      <div>
        <AuthField
          label="Confirm password"
          icon={Lock}
          type={p.showConfirmPassword ? 'text' : 'password'}
          value={p.confirmPassword}
          onChange={(e) => p.setConfirmPassword(e.target.value)}
          onFocus={() => p.onFocusField('confirmPassword')}
          onBlur={() => p.onFocusField(null)}
          autoComplete="new-password"
          required
          valid={p.confirmValid === true}
          error={p.confirmValid === false ? "Passwords don't match" : undefined}
          rightSlot={
            <button type="button" onClick={() => p.setShowConfirmPassword(!p.showConfirmPassword)} aria-label={p.showConfirmPassword ? 'Hide password' : 'Show password'} style={{ color: 'var(--color-text-secondary)' }}>
              {p.showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
      </div>

      <p className="text-[11.5px]" style={{ color: 'var(--color-text-secondary)' }}>
        By creating an account, you agree to our{' '}
        <a href="/terms" target="_blank" rel="noreferrer" className="underline">Terms</a> and{' '}
        <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>.
      </p>

      {p.error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[12.5px]" style={{ color: 'var(--color-danger)' }} role="alert" aria-live="assertive">
          {p.error}
        </motion.p>
      )}

      <SubmitButton loading={p.loading} success={p.success} disabled={!canSubmit}>
        <UserPlus className="h-4 w-4" /> Create My Account
      </SubmitButton>

      <button type="button" onClick={p.onSwitchMode} className="w-full text-center text-[12.5px] underline-offset-2 hover:underline" style={{ color: 'var(--color-text-secondary)' }}>
        Already have an account? Log in
      </button>

      <Divider />
      <DemoCta />
    </form>
  )
}

interface ReturningUserFormProps {
  email: string
  password: string; setPassword: (v: string) => void
  showPassword: boolean; setShowPassword: (v: boolean) => void
  loading: boolean; success: boolean; error: string | null
  capsLockOn: boolean
  onFocus: () => void; onBlur: () => void
  onKeyEvent: (e: React.KeyboardEvent<HTMLInputElement>) => void
  onSubmit: (e?: React.FormEvent) => void
  onUseAnother: () => void
  onForget: () => void
}

function ReturningUserForm(p: ReturningUserFormProps) {
  const initials = p.email.slice(0, 1).toUpperCase()
  return (
    <form onSubmit={p.onSubmit} className="space-y-4" noValidate>
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full grid place-items-center text-[16px] font-semibold shrink-0" style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}>
          {initials}
        </div>
        <div className="min-w-0">
          <h1 className="text-[19px] font-semibold tracking-tight truncate" style={{ color: 'var(--color-text)' }}>Welcome back.</h1>
          <p className="text-[13px] truncate" style={{ color: 'var(--color-text-secondary)' }}>{p.email}</p>
        </div>
      </div>

      <div>
        <AuthField
          label="Password"
          icon={Lock}
          type={p.showPassword ? 'text' : 'password'}
          value={p.password}
          onChange={(e) => p.setPassword(e.target.value)}
          onFocus={p.onFocus}
          onBlur={p.onBlur}
          onKeyUp={p.onKeyEvent}
          onKeyDown={p.onKeyEvent}
          autoComplete="current-password"
          autoFocus
          required
          rightSlot={
            <button type="button" onClick={() => p.setShowPassword(!p.showPassword)} aria-label={p.showPassword ? 'Hide password' : 'Show password'} style={{ color: 'var(--color-text-secondary)' }}>
              {p.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />
        <CapsLockWarning show={p.capsLockOn} />
      </div>

      {p.error && (
        <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-[12.5px]" style={{ color: 'var(--color-danger)' }} role="alert" aria-live="assertive">
          {p.error}
        </motion.p>
      )}

      <SubmitButton loading={p.loading} success={p.success} disabled={p.password.length === 0}>
        <LogIn className="h-4 w-4" /> Continue
      </SubmitButton>

      <div className="flex items-center justify-between text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
        <button type="button" onClick={p.onUseAnother} className="hover:underline">Use another account</button>
        <button type="button" onClick={p.onForget} className="hover:underline">Forget this account</button>
      </div>

      <Divider />
      <DemoCta />
    </form>
  )
}
