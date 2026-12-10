import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import arrowRightIcon from '../assets/icons/arrow-right.svg'
import squareCheckIcon from '../assets/icons/square-check.svg'
import AuthScreen from '../components/AuthScreen'
import { Button } from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Icon from '../components/ui/Icon'
import TextField from '../components/ui/TextField'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/cn'
import { rememberRequest } from '../lib/membership'
import { supabase } from '../lib/supabase'

type Mode = 'join' | 'create'

const topLinkClasses =
  'rounded-sm font-bold text-cobalt underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

// In the terms checkbox: opens in a new tab so the half-filled form isn't lost
const termsLinkClasses =
  'rounded-sm font-bold text-primary-deep underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function JoinPage() {
  return (
    <AuthScreen>
      <RegistrationForm />
    </AuthScreen>
  )
}

function RegistrationForm() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>('join')
  const [agreed, setAgreed] = useState(true)
  // Set while saving. Remembers whether this submit started signed out, so the account
  // fields don't vanish halfway through when sign-up signs the person in.
  const [submitting, setSubmitting] = useState<{ newAccount: boolean } | null>(null)
  const [error, setError] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')

  const busy = submitting !== null
  // Signed-in people without a family come here too; they only need the family step
  const newAccount = submitting?.newAccount ?? !user

  /** Creates the account if needed, then the family or the join request. */
  const save = async (form: FormData) => {
    const fullName = String(form.get('fullName')).trim()
    if (!fullName) return setError('Enter your full name.')

    let userId = user?.id
    if (!userId) {
      const email = String(form.get('email'))
      const { data, error } = await supabase.auth.signUp({
        email,
        password: String(form.get('password')),
        options: { data: { full_name: fullName } },
      })
      if (error) return setError(error.message)
      // No session means the project asks people to confirm their email first
      if (!data.session) return setConfirmEmail(email)
      userId = data.session.user.id
    }

    if (mode === 'create') {
      const familyName = String(form.get('familyName')).trim()
      if (!familyName) return setError('Enter a family name.')
      // The database makes this user its coordinator and picks a random invite code
      const { error } = await supabase.rpc('create_family', { family_name: familyName, full_name: fullName })
      if (error) throw error
      return navigate('/family')
    }

    // Codes can only be looked up once signed in
    const code = String(form.get('inviteCode')).trim().toUpperCase()
    const found = await supabase.rpc('find_family_by_code', { code })
    if (found.error) throw found.error
    if (found.data.length === 0) {
      return setError("We couldn't find a family with that code. Check it with your family coordinator.")
    }

    const { data: status, error } = await supabase.rpc('request_to_join', { code, full_name: fullName })
    if (error) throw error
    if (status === 'approved') return navigate('/family')
    await rememberRequest(userId, code)
    navigate('/request-sent')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setSubmitting({ newAccount: !user })
    setError('')
    setConfirmEmail('')
    try {
      await save(form)
    } catch {
      setError('Something went wrong while saving. Check your connection and try again.')
    }
    setSubmitting(null)
  }

  if (loading) return <p className="text-label font-semibold text-ink-soft">Loading…</p>

  return (
    <div className="flex w-full max-w-110 flex-col gap-7 lg:max-w-none">
      <p className="flex flex-wrap justify-end gap-2 border-b border-mint-divider pb-3 text-base">
        {newAccount ? (
          <>
            <span className="font-semibold text-primary">Already part of CareCapsule?</span>
            <Link to="/sign-in" className={topLinkClasses}>
              Sign in
            </Link>
          </>
        ) : (
          <>
            <span className="font-semibold break-all text-primary">Signed in as {user?.email}</span>
            <button type="button" onClick={() => supabase.auth.signOut({ scope: 'local' })} className={topLinkClasses}>
              Log out
            </button>
          </>
        )}
      </p>

      <div className="flex flex-col items-start gap-3 rounded-panel bg-mint-50 pt-5">
        <Chip className="whitespace-pre">{newAccount ? '01  ACCOUNT & FAMILY' : 'YOUR FAMILY'}</Chip>
        <h1 className="text-title-lg font-extrabold text-ink text-shadow-glow sm:text-headline-sm sm:leading-normal">
          Your people are waiting.
        </h1>
        <p className="text-body-lg leading-[1.6] font-semibold text-primary">
          {mode === 'join'
            ? `${newAccount ? 'Create your account and ask' : 'Ask'} to join your family's space.`
            : `${newAccount ? 'Create your account and start' : 'Start'} a new family space.`}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-7">
        <div className="flex flex-col gap-4">
          <TextField
            size="lg"
            label="Full name"
            name="fullName"
            autoComplete="name"
            required
            defaultValue={String(user?.user_metadata.full_name ?? '')}
          />
          {newAccount && (
            <>
              <TextField size="lg" label="Email address" name="email" type="email" autoComplete="email" required />
              <TextField
                size="lg"
                label="Password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                hint="At least 12 characters. Make it something only you know."
              />
            </>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <FamilyModeSwitch mode={mode} onChange={setMode} />

          {mode === 'join' ? (
            <TextField
              size="lg"
              label="Family invitation code"
              name="inviteCode"
              autoComplete="off"
              required
              placeholder="e.g. LANE-1A2B3C4D"
            />
          ) : (
            <TextField size="lg" label="Family name" name="familyName" required placeholder="e.g. Lane family" />
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-notice bg-mint-50 p-4 text-base leading-[1.6] font-semibold text-primary has-focus-visible:outline-2 has-focus-visible:outline-primary">
          <input
            type="checkbox"
            name="terms"
            required
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="sr-only"
          />
          {agreed ? (
            <Icon src={squareCheckIcon} />
          ) : (
            <span aria-hidden="true" className="m-0.75 size-3 shrink-0 rounded-[3px] border-[1.7px] border-primary" />
          )}
          <span>
            I agree to the{' '}
            <a href="/terms" target="_blank" rel="noopener noreferrer" className={termsLinkClasses}>
              Terms<span className="sr-only"> (opens in a new tab)</span>
            </a>{' '}
            and{' '}
            <a href="/privacy" target="_blank" rel="noopener noreferrer" className={termsLinkClasses}>
              Privacy Policy<span className="sr-only"> (opens in a new tab)</span>
            </a>
            {mode === 'join' ? ', and understand my family coordinator will review my request.' : '.'}
          </span>
        </label>

        <p role="alert" className="text-base font-bold text-ink empty:hidden">
          {error}
        </p>
        <p aria-live="polite" className="text-base font-bold text-primary empty:hidden">
          {confirmEmail && `Check ${confirmEmail} for a confirmation link, then sign in.`}
        </p>

        <Button type="submit" size="lg" className="w-full" disabled={busy} icon={<Icon src={arrowRightIcon} />}>
          {busy ? 'Saving…' : submitLabel(mode, newAccount)}
        </Button>
      </form>
    </div>
  )
}

function submitLabel(mode: Mode, newAccount: boolean) {
  if (mode === 'join') return newAccount ? 'Create account & send request' : 'Send request'
  return newAccount ? 'Create account & family' : 'Create family'
}

/** Two-option toggle between joining an existing family and creating a new one. */
function FamilyModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const options: { value: Mode; label: string }[] = [
    { value: 'join', label: 'Join a family' },
    { value: 'create', label: 'Create a family' },
  ]

  return (
    <div
      role="radiogroup"
      aria-label="Family"
      className="flex h-13 gap-1 rounded-brand-sm border border-mint-line bg-mint-50 p-1"
    >
      {options.map((option) => {
        const selected = mode === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex-1 rounded-segment text-base font-bold transition',
              'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              selected ? 'border border-mint-line bg-white text-primary' : 'text-cobalt hover:bg-white/60',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
