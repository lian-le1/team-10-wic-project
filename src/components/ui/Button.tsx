import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'cobalt' | 'cornflower' | 'outline' | 'soft-outline' | 'quiet' | 'mint'
type Size = 'sm' | 'md' | 'lg' | 'xl' | 'hero'

const variantClasses: Record<Variant, string> = {
  primary: 'bg-primary font-bold text-white hover:brightness-110 focus-visible:outline-primary',
  /** White pill with ink text and a soft mint border */
  'soft-outline':
    'border-2 border-mint-200 bg-white font-bold text-ink hover:bg-mint-50 focus-visible:outline-primary',
  cobalt: 'bg-cobalt font-bold text-white hover:brightness-95 focus-visible:outline-cobalt',
  cornflower: 'bg-cornflower-500 font-bold text-white hover:brightness-95 focus-visible:outline-cornflower-500',
  outline:
    'border border-primary bg-white font-bold text-primary hover:bg-mint-50 focus-visible:outline-primary',
  /** Secondary action next to a primary button, e.g. "Decline" */
  quiet: 'border border-mint-line bg-white font-bold text-primary hover:bg-mint-50 focus-visible:outline-primary',
  /** Mint pill on the deep green band: forest text 9.5:1 */
  mint: 'bg-mint-200 font-extrabold text-forest hover:bg-mint-100 focus-visible:outline-mint-200',
}

const sizeClasses: Record<Size, string> = {
  sm: 'h-10 px-4 text-label',
  md: 'h-11.5 px-5 text-label',
  lg: 'h-13 px-5.5 text-body',
  xl: 'h-13.5 px-6 text-body',
  /** Large 56px target with 18px text, for the welcome hero */
  hero: 'h-14 px-7 text-body-xl',
}

type StyleProps = {
  variant?: Variant
  size?: Size
  /** Icon shown before the label */
  icon?: ReactNode
  /** Let a long label wrap onto more lines: the size's height becomes a minimum */
  wrap?: boolean
  className?: string
  children: ReactNode
}

function buttonClasses(variant: Variant, size: Size, wrap: boolean, className?: string) {
  return cn(
    'inline-flex items-center justify-center gap-2.25 rounded-full transition',
    wrap ? 'py-2 text-center leading-snug whitespace-normal' : 'whitespace-nowrap',
    'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
    variantClasses[variant],
    // h-11.5 → min-h-11.5, so a wrapped label grows the button instead of overflowing it
    wrap ? sizeClasses[size].replace(/^h-/, 'min-h-') : sizeClasses[size],
    className,
  )
}

export function Button({
  variant = 'primary',
  size = 'lg',
  icon,
  wrap = false,
  className,
  children,
  type = 'button',
  ...rest
}: StyleProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClasses(variant, size, wrap, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}

/** A link styled as a button. Paths starting with "/" use the router; anything else (e.g. "#section") is a plain link. */
export function ButtonLink({
  variant = 'primary',
  size = 'lg',
  icon,
  wrap = false,
  className,
  children,
  href,
  ...rest
}: StyleProps & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const classes = buttonClasses(variant, size, wrap, className)
  if (href.startsWith('/')) {
    return (
      <Link to={href} className={classes} {...rest}>
        {icon}
        {children}
      </Link>
    )
  }
  return (
    <a href={href} className={classes} {...rest}>
      {icon}
      {children}
    </a>
  )
}
