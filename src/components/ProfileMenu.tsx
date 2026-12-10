import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useUpdateProfile } from '../hooks/useFamilyManagement'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/cn'
import { calendarColors, fullName, refusalMessage } from '../lib/family'
import { initials } from '../lib/initials'
import { supabase } from '../lib/supabase'
import type { CalendarColor } from '../types/models'
import Avatar from './ui/Avatar'
import { Button } from './ui/Button'
import { ErrorState } from './ui/QueryState'
import TextField from './ui/TextField'

const colorNames: Record<CalendarColor, string> = {
  teal: 'Teal',
  dusk: 'Dusk',
  bronze: 'Bronze',
  cornflower: 'Cornflower',
}

/**
 * The signed-in person's account menu, opened from their profile picture: their
 * name and email, "Edit profile" (name and color), and "Log out". A disclosure (the
 * button says whether it's open); Escape or a click outside closes it.
 *
 * `placement` "dropdown" floats under the top bar's avatar; "inline" opens in
 * the sidebar's flow, under the name, so it isn't clipped by the narrow column.
 */
export default function ProfileMenu({ placement }: { placement: 'dropdown' | 'inline' }) {
  const { currentMember } = useCurrentFamily()
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [logOutFailed, setLogOutFailed] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const name = fullName(currentMember)

  const close = (returnFocus: boolean) => {
    setOpen(false)
    setEditing(false)
    if (returnFocus) triggerRef.current?.focus()
  }

  // Escape closes and returns focus; a click outside closes
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close(true)
    }
    const onPointer = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  // Opening moves focus to the first action
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>('button, input')?.focus()
  }, [open, editing])

  const logOut = async () => {
    setLogOutFailed(false)
    // 'local' signs out this browser only; RequireAuth then leaves the logged-in pages
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setLogOutFailed(true)
  }

  return (
    <div ref={wrapperRef} className={cn('relative', placement === 'inline' && 'flex flex-col gap-3')}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={placement === 'dropdown' ? `Account menu for ${name}` : undefined}
        onClick={() => (open ? close(false) : (setSaved(false), setOpen(true)))}
        className={cn(
          'flex items-center gap-2.5 rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          placement === 'inline' && 'w-full rounded-brand p-1 hover:bg-mint-50',
        )}
      >
        <Avatar
          initials={initials(name)}
          color={currentMember.calendarColor}
          size={placement === 'dropdown' ? 'xs' : 'md'}
        />
        {placement === 'inline' && (
          <>
            <span className="flex min-w-0 flex-1 flex-col">
              <span title={name} className="truncate text-base font-bold text-ink">
                {name}
              </span>
              <span className="truncate text-base font-semibold text-ink-soft">
                {currentMember.role === 'coordinator' ? 'Family coordinator' : 'Family member'}
              </span>
              {user?.email && (
                <span title={user.email} className="truncate text-base font-semibold text-ink-soft">
                  {user.email}
                </span>
              )}
            </span>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={cn('size-5 shrink-0 text-primary transition-transform', open && 'rotate-180')}
            >
              <path d="M5 7.5l5 5 5-5" />
            </svg>
          </>
        )}
      </button>

      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className={cn(
          'flex-col gap-4 rounded-tile border border-mint-line bg-white p-4',
          open && 'flex',
          placement === 'dropdown' && 'absolute top-full right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2.5rem)] shadow-float',
        )}
      >
        <div className="flex flex-col gap-0.5">
          <p title={name} className="truncate text-body-lg font-bold text-ink">
            {name}
          </p>
          <p title={user?.email} className="truncate text-base font-semibold text-ink-soft">
            {user?.email}
          </p>
        </div>

        {editing ? (
          <ProfileForm
            onDone={() => {
              setEditing(false)
              setSaved(true)
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <div className="flex flex-col gap-2">
            <p role="status" className="text-base font-bold text-primary-deep empty:hidden">
              {saved && 'Your name and color are saved.'}
            </p>
            <Button variant="outline" size="md" wrap className="w-full" onClick={() => setEditing(true)}>
              Edit profile
            </Button>
            <Button variant="quiet" size="md" wrap className="w-full" onClick={logOut}>
              Log out
            </Button>
            <p role="alert" className="text-base font-semibold text-danger-800 empty:hidden">
              {logOutFailed && "Couldn't log out. Check your connection and try again."}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

/** First name, last name and calendar color, saved to your own family_members row. */
function ProfileForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const { currentMember } = useCurrentFamily()
  const save = useUpdateProfile()
  const [color, setColor] = useState<CalendarColor>(currentMember.calendarColor)
  const [error, setError] = useState('')
  const colorLabelId = useId()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const firstName = String(data.get('firstName')).trim()
    const lastName = String(data.get('lastName')).trim()
    if (!firstName) {
      setError('Enter your first name.')
      return
    }
    save.mutate({ firstName, lastName, calendarColor: color }, { onSuccess: onDone })
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <TextField
        label="First name"
        name="firstName"
        defaultValue={currentMember.firstName}
        autoComplete="given-name"
        required
        error={error}
        onChange={() => setError('')}
      />
      <TextField label="Last name" name="lastName" defaultValue={currentMember.lastName} autoComplete="family-name" />
      <div className="flex flex-col gap-2">
        <p id={colorLabelId} className="text-base font-bold text-ink">
          Your color
        </p>
        <div role="radiogroup" aria-labelledby={colorLabelId} className="grid grid-cols-2 gap-2">
          {calendarColors.map((option) => {
            const checked = option === color
            return (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setColor(option)}
                className={cn(
                  'flex min-h-12 items-center gap-2 rounded-brand-sm border-2 px-2 text-base font-bold text-ink transition',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  checked ? 'border-primary-deep bg-mint-50' : 'border-mint-line bg-white hover:bg-mint-50',
                )}
              >
                <Avatar initials={initials(fullName(currentMember))} color={option} size="xs" />
                {colorNames[option]}
              </button>
            )
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="md" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
        <Button variant="quiet" size="md" onClick={onCancel}>
          Cancel
        </Button>
      </div>
      {save.isError && <ErrorState message={refusalMessage(save.error)} />}
    </form>
  )
}
