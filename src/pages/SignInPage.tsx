import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import arrowRightIcon from '../assets/icons/arrow-right.svg'
import AuthScreen from '../components/AuthScreen'
import HomeRedirect from '../components/HomeRedirect'
import { Button } from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Icon from '../components/ui/Icon'
import TextField from '../components/ui/TextField'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'

export default function SignInPage() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Covers both arriving already signed in and a successful sign-in below
  if (user) return <HomeRedirect userId={user.id} />

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    if (error) setError(error.message)
    setBusy(false)
  }

  return (
    <AuthScreen>
      <div className="flex w-full max-w-110 flex-col gap-7 lg:max-w-none">
        <p className="flex flex-wrap justify-end gap-2 border-b border-mint-divider pb-3 text-base">
          <span className="font-semibold text-primary">New to CareCapsule?</span>
          <Link
            to="/join"
            className="rounded-sm font-bold text-cobalt underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Create an account
          </Link>
        </p>

        <div className="flex flex-col items-start gap-3 rounded-panel bg-mint-50 pt-5">
          <Chip>SIGN IN</Chip>
          <h1 className="text-title-lg font-extrabold text-ink text-shadow-glow sm:text-headline-sm sm:leading-normal">
            Welcome back.
          </h1>
          <p className="text-body-lg leading-[1.6] font-semibold text-primary">
            Sign in to see how your family is doing.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-7">
          <div className="flex flex-col gap-4">
            <TextField size="lg" label="Email address" name="email" type="email" autoComplete="email" required />
            <TextField size="lg" label="Password" name="password" type="password" autoComplete="current-password" required />
          </div>

          <p role="alert" className="text-base font-bold text-ink empty:hidden">
            {error}
          </p>

          <Button type="submit" size="lg" className="w-full" disabled={busy} icon={<Icon src={arrowRightIcon} />}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </AuthScreen>
  )
}
