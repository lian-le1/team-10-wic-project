import type { ReactNode } from 'react'
import shieldCheckIcon from '../assets/icons/shield-check-cornflower.svg'
import familyPhoto from '../assets/images/family-laptop.png'
import Logo from './Logo'
import Icon from './ui/Icon'

/** Shell shared by the Join and Sign in screens: welcome panel beside the form. */
export default function AuthScreen({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      <WelcomePanel />
      <main className="flex flex-1 justify-center px-5 py-8 md:px-10 lg:px-27.5 lg:py-11">{children}</main>
    </div>
  )
}

function WelcomePanel() {
  return (
    <aside className="flex flex-col gap-8 border-mint-line bg-mint-100 px-5 py-8 md:px-10 lg:w-150 lg:shrink-0 lg:gap-10 lg:border-r lg:p-14">
      <Logo onMint />

      <div className="flex flex-col gap-5 rounded-panel bg-mint-50 pt-6">
        <p className="text-headline-sm font-extrabold text-balance text-ink text-shadow-glow lg:text-headline-xl">
          Good care starts <br className="hidden sm:inline" />
          with good company.
        </p>
        <p className="text-body-xl font-semibold text-primary">Take care of your loved ones from your fingertips</p>
      </div>

      <img
        src={familyPhoto}
        alt="An older couple laughing together while looking at a laptop"
        className="hidden aspect-488/390 w-full rounded-card border border-mint-line object-cover md:block"
      />

      <div className="flex items-center gap-3 rounded-notice border border-cornflower-300 bg-cornflower-50 p-4">
        <Icon src={shieldCheckIcon} />
        <p className="text-base leading-[1.6] font-semibold text-cornflower-700">
          A private space for the people who matter most.
          <br />
          Your family approves every new member.
        </p>
      </div>
    </aside>
  )
}
