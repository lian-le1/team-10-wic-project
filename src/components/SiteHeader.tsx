import { useState } from 'react'
import { Link } from 'react-router'
import Logo from './Logo'
import { Button, ButtonLink } from './ui/Button'
import Container from './ui/Container'

const navLinks = [
  // "/#…" so the links also work from other public pages (e.g. the 404 page)
  { label: 'Why CareCapsule', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Your privacy', href: '/#privacy' },
]

const linkClasses =
  'whitespace-nowrap text-label font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm'

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header>
      <Container className="flex h-16 items-center justify-between md:h-24 lg:px-gutter">
        <Logo />

        {/* Inline from 1280px; narrower screens use the menu, so the links never wrap */}
        <nav aria-label="Main" className="hidden xl:block">
          <ul className="flex items-center gap-8">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className={linkClasses}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-6">
          <div className="hidden items-center gap-6 md:flex">
            <Link to="/sign-in" className={linkClasses}>
              Sign in
            </Link>
            <ButtonLink href="/join" size="md">
              Bring your family together
            </ButtonLink>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </Button>
        </div>
      </Container>

      {menuOpen && (
        <Container className="pb-6 xl:hidden">
          <nav id="mobile-menu" aria-label="Main" className="flex flex-col gap-6 rounded-card bg-white p-6 shadow-card">
            <ul className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={linkClasses} onClick={closeMenu}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex flex-col items-start gap-4 md:hidden">
              <Link to="/sign-in" className={linkClasses} onClick={closeMenu}>
                Sign in
              </Link>
              <ButtonLink href="/join" size="md" onClick={closeMenu}>
                Bring your family together
              </ButtonLink>
            </div>
          </nav>
        </Container>
      )}
    </header>
  )
}
