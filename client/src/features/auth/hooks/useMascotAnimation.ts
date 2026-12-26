export type MascotPose =
  | 'idle'
  | 'greeting'
  | 'curious'
  | 'shy'
  | 'concerned'
  | 'thinking'
  | 'celebrating-login'
  | 'celebrating-register'

export interface MascotInputs {
  focusField: 'name' | 'email' | 'password' | 'confirmPassword' | null
  /** The visible, already-on-screen name the visitor typed — never anything from the
   *  password fields. Used only to render a greeting; rendered as plain React text
   *  (never dangerouslySetInnerHTML), so it can't inject markup. */
  firstName: string
  nameValid: boolean
  emailValid: boolean
  /** Meets the real backend's minimum length — never the password value itself. */
  passwordValid: boolean
  /** null when the confirm field is empty (not yet applicable). */
  confirmValid: boolean | null
  submitting: boolean
  formError: boolean
  success: 'login' | 'register' | null
}

export interface MascotOutput {
  pose: MascotPose
  bubble: string | null
}

/**
 * Pure derivation of the mascot's pose + speech bubble from form *state* — booleans,
 * validity flags and the one already-visible field (name). The password and confirm
 * password values themselves never pass through here; only whether they currently
 * satisfy the backend's rules (see register.dto.ts: min 8 characters).
 */
export function useMascotAnimation(inputs: MascotInputs): MascotOutput {
  const {
    focusField, firstName, nameValid, emailValid, confirmValid,
    submitting, formError, success,
  } = inputs

  if (success === 'login') return { pose: 'celebrating-login', bubble: 'Welcome back!' }
  if (success === 'register') return { pose: 'celebrating-register', bubble: 'Your journey begins!' }

  if (focusField === 'password' || focusField === 'confirmPassword') {
    return { pose: 'shy', bubble: 'Your secret is safe.' }
  }

  if (submitting) return { pose: 'thinking', bubble: null }

  if (formError) return { pose: 'concerned', bubble: null }

  if (focusField === 'name') {
    const trimmed = firstName.trim().split(/\s+/)[0] ?? ''
    if (nameValid && trimmed) return { pose: 'greeting', bubble: `Nice to meet you, ${trimmed}!` }
    return { pose: 'curious', bubble: null }
  }

  if (focusField === 'email') {
    return { pose: 'curious', bubble: null }
  }

  // Idle: a lingering confirm-password mismatch after the user has moved on is a
  // gentle cue, not an error state, so it doesn't fight with `concerned` above.
  if (confirmValid === false) return { pose: 'curious', bubble: null }
  void emailValid
  return { pose: 'idle', bubble: null }
}
