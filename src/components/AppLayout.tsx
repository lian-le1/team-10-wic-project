import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import bellIcon from '../assets/icons/bell.svg'
import calendarIcon from '../assets/icons/calendar-days-teal.svg'
import chevronDownIcon from '../assets/icons/chevron-down-sm.svg'
import chevronsUpDownIcon from '../assets/icons/chevrons-up-down.svg'
import clockIcon from '../assets/icons/clock.svg'
import circleHelpIcon from '../assets/icons/circle-help.svg'
import heartHandshakeIcon from '../assets/icons/heart-handshake.svg'
import houseHeartIcon from '../assets/icons/house-heart.svg'
import houseIcon from '../assets/icons/house.svg'
import pillIcon from '../assets/icons/pill-md.svg'
import usersIcon from '../assets/icons/users.svg'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useLargeView } from '../hooks/useLargeView'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { fullName } from '../lib/family'
import { initials } from '../lib/initials'
import { supabase } from '../lib/supabase'
import Logo from './Logo'
import Avatar from './ui/Avatar'
import { Button } from './ui/Button'
import Icon from './ui/Icon'

const navItems = [
  { to: '/family', label: 'Family overview', icon: houseIcon, end: true },
  { to: '/calendar', label: 'Family calendar', icon: calendarIcon },
  { to: '/manage', label: 'Family management', icon: usersIcon },
  { to: '/medications', label: 'Medication inventory', icon: pillIcon },
  { to: '/today', label: 'Large view', icon: clockIcon },
]

/** Shell for every logged-in screen: sidebar navigation, utility bar, and the page in <Outlet />. */
export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { currentMember } = useCurrentFamily()
  const now = useNow()
  const largeView = useLargeView()
  const { pathname } = useLocation()

  // Family overview's large view shows only the big dose cards: no sidebar or utility bar
  if (largeView && pathname.replace(/\/$/, '') === '/family') return <Outlet />

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Desktop: always-visible sidebar */}
      <aside className="sticky top-0 hidden h-screen w-61 shrink-0 overflow-y-auto border-r border-mint-200 bg-surface lg:block">
        <Sidebar />
      </aside>

      {/* Phone/tablet: the same sidebar as a slide-over menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-ink/30"
            onClick={() => setMenuOpen(false)}
          />
          <aside id="app-menu" className="relative h-full w-72 max-w-[85vw] overflow-y-auto bg-surface shadow-float">
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-primary px-5 md:px-10 lg:h-21">
          <div className="flex items-center gap-3 lg:hidden">
            <Button
              variant="outline"
              size="sm"
              aria-expanded={menuOpen}
              aria-controls="app-menu"
              onClick={() => setMenuOpen(true)}
            >
              Menu
            </Button>
          </div>
          <p className="hidden text-caption font-semibold text-ink-subtle lg:block">
            Your family, a little more connected.
          </p>

          <div className="flex items-center gap-4 sm:gap-6">
            <p className="hidden text-caption font-semibold text-primary sm:block">
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </p>
            {/* Notifications aren't built yet, so the bell is decorative for now. */}
            <Icon src={bellIcon} />
            <Avatar initials={initials(fullName(currentMember))} color={currentMember.calendarColor} size="xs" />
          </div>
        </header>

        <main className="flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

/** Signing out is enough: RequireAuth then leaves the logged-in pages. */
function LogOutButton() {
  const [failed, setFailed] = useState(false)

  const logOut = async () => {
    setFailed(false)
    // 'local' signs out this browser only, not the person's other devices
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) setFailed(true)
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="outline" size="sm" className="w-full" onClick={logOut}>
        Log out
      </Button>
      <p role="alert" className="text-micro font-semibold text-ink empty:hidden">
        {failed && "Couldn't log out. Check your connection and try again."}
      </p>
    </div>
  )
}

/** Sidebar contents, shared by the desktop column and the mobile menu. `onNavigate` lets the mobile menu close itself. */
function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { family, currentMember } = useCurrentFamily()
  const currentMemberName = fullName(currentMember)
  return (
    <div className="flex min-h-full flex-col gap-8 px-5 pt-8 pb-6">
      <Logo size="sm" to="/family" />

      {/* Switching families needs Supabase; this shows the active family only for now. */}
      <div className="flex items-center gap-2 rounded-brand-sm bg-mint-100 p-3">
        <Icon src={houseHeartIcon} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-label font-bold text-ink">{family.name}</p>
          <p className="text-tiny font-semibold text-ink-soft">
            {family.memberIds.length} {family.memberIds.length === 1 ? 'member' : 'members'} · Switch
          </p>
        </div>
        <Icon src={chevronsUpDownIcon} />
      </div>

      <nav aria-label="App">
        <ul className="flex flex-col gap-1">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex h-12 items-center gap-3 rounded-segment px-3.5 text-label transition',
                    'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
                    isActive
                      ? 'bg-mint-100 font-bold text-ink'
                      : 'bg-white font-semibold text-primary hover:bg-mint-50',
                  )
                }
              >
                <Icon src={item.icon} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col items-start gap-3 rounded-brand border border-primary bg-mint-50 p-4">
        <Icon src={heartHandshakeIcon} />
        <p className="text-label font-bold text-ink">A little care goes a long way.</p>
        <p className="text-caption leading-[1.6] font-semibold text-primary">Send someone a check-in today.</p>
      </div>

      <div className="mt-auto flex flex-col gap-5.5 pt-10">
        {/* Help and the account menu have no pages yet. */}
        <p className="flex items-center gap-2.5 text-caption font-semibold text-ink-soft">
          <Icon src={circleHelpIcon} />
          Help &amp; support
        </p>
        <div className="flex items-center gap-2.5">
          <Avatar initials={initials(currentMemberName)} color={currentMember.calendarColor} />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-caption font-bold text-ink">{currentMemberName}</p>
            <p className="text-micro font-semibold text-ink-subtle">
              {currentMember.role === 'coordinator' ? 'Family coordinator' : 'Family member'}
            </p>
          </div>
          <Icon src={chevronDownIcon} />
        </div>
        <LogOutButton />
      </div>
    </div>
  )
}
