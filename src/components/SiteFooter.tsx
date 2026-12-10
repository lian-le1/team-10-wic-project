import { Link } from 'react-router'
import { helpMailto } from '../lib/contact'
import Logo from './Logo'
import Container from './ui/Container'

const linkClasses =
  'rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function SiteFooter() {
  return (
    <footer className="border-t border-mint-200 bg-canvas">
      <Container className="flex flex-col gap-8 py-11 md:flex-row md:items-center md:justify-between lg:px-gutter">
        <div className="flex flex-col gap-3">
          <Logo size="sm" />
          <p className="text-eyebrow font-semibold text-primary">© 2026 CareCapsule. A little care, together.</p>
        </div>

        <ul className="flex flex-wrap gap-8 text-label font-bold text-primary">
          <li>
            <Link to="/help" className={linkClasses}>
              Help
            </Link>
          </li>
          <li>
            <Link to="/privacy" className={linkClasses}>
              Privacy
            </Link>
          </li>
          <li>
            <Link to="/terms" className={linkClasses}>
              Terms
            </Link>
          </li>
          <li>
            <a href={helpMailto} className={linkClasses}>
              Contact us
            </a>
          </li>
        </ul>

        <p className="max-w-65 text-micro leading-[1.6] font-semibold text-primary">
          Design concept with sample information. Not a live medication service.
        </p>
      </Container>
    </footer>
  )
}
