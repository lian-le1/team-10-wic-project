import arrowRightIcon from '../assets/icons/arrow-right.svg'
import arrowRightTealIcon from '../assets/icons/arrow-right-teal.svg'
import calendarCheckIcon from '../assets/icons/calendar-check.svg'
import calendarDaysIcon from '../assets/icons/calendar-days.svg'
import circleCheckIcon from '../assets/icons/circle-check.svg'
import circleXIcon from '../assets/icons/circle-x.svg'
import clockIcon from '../assets/icons/clock.svg'
import heartHandshakeIcon from '../assets/icons/heart-handshake.svg'
import messageCircleHeartIcon from '../assets/icons/message-circle-heart.svg'
import pillIcon from '../assets/icons/pill.svg'
import quoteIcon from '../assets/icons/quote.svg'
import usersIcon from '../assets/icons/users.svg'
import { Accordion, AccordionItem } from '../components/ui/Accordion'
import Avatar from '../components/ui/Avatar'
import { ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'
import Chip from '../components/ui/Chip'
import Container from '../components/ui/Container'
import Icon from '../components/ui/Icon'
import IconBadge from '../components/ui/IconBadge'
import SectionHeading from '../components/ui/SectionHeading'
import { useNow } from '../hooks/useNow'
import { useAuth } from '../lib/auth'
import { cn } from '../lib/cn'

const principles = [
  { icon: calendarCheckIcon, label: 'One shared schedule' },
  { icon: usersIcon, label: 'Everyone in the loop' },
  { icon: heartHandshakeIcon, label: 'Care, without the overwhelm' },
]

const features = [
  {
    icon: pillIcon,
    title: 'A home for every medication',
    body: 'Keep names, schedules, duration, and expiration dates together. No more scattered notes.',
    tone: 'default',
  },
  {
    icon: calendarDaysIcon,
    title: 'A rhythm you can share',
    body: "See everyone's routines in one calm calendar, with a clear view of what's coming next.",
    tone: 'cornflower',
  },
  {
    icon: messageCircleHeartIcon,
    title: 'Small check-ins. Big comfort.',
    body: "Let loved ones know how you're doing, and know when someone could use a little support.",
    tone: 'default',
  },
] as const

const steps = [
  { title: 'Bring your people', body: 'Create a family or request to join with a private invitation code.' },
  {
    title: 'Add the essentials',
    body: 'Enter medication details from the package and care plan. Review everything before saving.',
  },
  { title: 'Find your rhythm', body: 'Follow your shared schedule and send a check-in along the way.' },
]

const scheduleItems = [
  { initials: 'DM', title: 'David · Morning medications', status: '8:00 AM · Taken', done: true },
  { initials: 'OM', title: 'Olivia · Vitamin D3', status: '9:00 AM · Taken', done: true },
  { initials: 'EM', title: 'Emma · Ferrous sulfate', status: '12:00 PM · Upcoming', done: false },
]

const faqs = [
  {
    question: 'Who can join my family space?',
    answer: "Anyone you invite. A coordinator reviews requests before new members can see your family's information.",
  },
  {
    question: 'Can I be part of more than one family?',
    answer: 'Yes. Switch family spaces from the family control in your workspace.',
  },
  {
    question: 'Does CareCapsule give medical advice?',
    answer:
      'No. Always confirm medication details with a doctor or pharmacist. Use the care-team contact option when you have questions.',
  },
]

// The sign-up flow doesn't exist yet, so the "create your family space" buttons have no action.
export default function WelcomePage() {
  return (
    <>
      <Hero />
      <CarePrinciples />
      <Features />
      <HowItWorks />
      <SharedOverview />
      <Privacy />
      <FamilyPerspective />
      <Faq />
      <GetStarted />
    </>
  )
}

/** "Lian's", "James'" — or "your" when nobody is signed in */
function fridgeOwner(fullName: unknown) {
  const firstName = typeof fullName === 'string' ? fullName.trim().split(/\s+/)[0] : ''
  if (!firstName) return 'your'
  return firstName.endsWith('s') ? `${firstName}'` : `${firstName}'s`
}

function Hero() {
  const { user } = useAuth()
  const now = useNow()
  const owner = fridgeOwner(user?.user_metadata.full_name)
  const weekday = now.toLocaleDateString('en-US', { weekday: 'long' })

  return (
    <section aria-labelledby="hero-title">
      <Container className="flex flex-col items-center gap-12 pt-8 pb-16 lg:px-gutter lg:pt-12 lg:pb-20">
        <div className="flex max-w-250 flex-col items-center gap-6 text-center">
          <p className="text-base font-extrabold tracking-widest text-primary-strong uppercase">
            <time dateTime={now.toISOString()}>
              {weekday}, {formatClock(now)}
            </time>{' '}
            on {owner} fridge
          </p>
          <h1
            id="hero-title"
            className="text-headline-sm leading-[1.07] font-extrabold tracking-tight text-ink sm:text-display"
          >
            Everyone's day, at a glance. <span className="block text-primary-strong">No calling around.</span>
          </h1>
          <p className="max-w-215 text-body-xl leading-[1.6] font-semibold text-ink-muted sm:text-lead">
            Track medications, doses and check-ins for the people you care for. Like notes on the fridge, but the whole
            family can see them from anywhere.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <ButtonLink href="/join" variant="strong" size="hero">
              Create your family space
            </ButtonLink>
            <ButtonLink href="#how-it-works" variant="soft-outline" size="hero">
              See how it works
            </ButtonLink>
          </div>
        </div>

        <FridgeTimeline now={now} />
      </Container>
    </section>
  )
}

// The fridge timeline in the hero: a sample family day from 8 AM to 8 PM
const DAY_START = 8 * 60
const DAY_END = 20 * 60

type NoteTone = 'yellow' | 'pink' | 'blue' | 'mint' | 'next'
type FridgeNote = {
  minutes: number
  /** "8:05 AM · Dad", or "Up next · 6 PM" for the dashed note */
  meta: string
  initials: string
  avatar: 'teal' | 'dusk' | 'cobalt' | 'bronze'
  text: string
  tone: NoteTone
  side: 'top' | 'bottom'
}

const fridgeNotes: FridgeNote[] = [
  {
    minutes: 8 * 60 + 5,
    meta: '8:05 AM · Dad',
    initials: 'DM',
    avatar: 'teal',
    text: 'Morning pills taken. Feeling good!',
    tone: 'yellow',
    side: 'top',
  },
  {
    minutes: 9 * 60 + 10,
    meta: '9:10 AM · Mum',
    initials: 'OM',
    avatar: 'dusk',
    text: 'All good. See you at dinner!',
    tone: 'pink',
    side: 'bottom',
  },
  {
    minutes: 12 * 60,
    meta: '12:00 PM · Mum',
    initials: 'OM',
    avatar: 'dusk',
    text: 'Iron taken with lunch',
    tone: 'pink',
    side: 'top',
  },
  {
    minutes: 13 * 60 + 25,
    meta: '1:25 PM · Leo',
    initials: 'LM',
    avatar: 'cobalt',
    text: "Grabbing Dad's refill on my way home",
    tone: 'blue',
    side: 'bottom',
  },
  {
    minutes: 14 * 60 + 35,
    meta: '2:35 PM · Dad',
    initials: 'DM',
    avatar: 'teal',
    text: 'Nap done, feeling rested',
    tone: 'yellow',
    side: 'top',
  },
  {
    minutes: 15 * 60 + 40,
    meta: '3:40 PM · Emma',
    initials: 'EM',
    avatar: 'bronze',
    text: 'Called Dr. Shah about the new dose',
    tone: 'mint',
    side: 'bottom',
  },
  {
    minutes: 18 * 60,
    meta: 'Up next · 6 PM',
    initials: 'DM',
    avatar: 'teal',
    text: "Dad's Metformin",
    tone: 'next',
    side: 'top',
  },
]

const fridgeDoses = [
  { minutes: 8 * 60, label: '8:00 AM', taken: true },
  { minutes: 9 * 60, label: '9:00 AM', taken: true },
  { minutes: 12 * 60, label: '12:00 PM', taken: true },
  { minutes: 18 * 60, label: '6:00 PM', taken: false },
  { minutes: 20 * 60, label: '8:00 PM', taken: false },
]

const hourLabels = [
  { minutes: 8 * 60, label: '8 AM' },
  { minutes: 11 * 60, label: '11 AM' },
  { minutes: 14 * 60, label: '2 PM' },
  { minutes: 17 * 60, label: '5 PM' },
  { minutes: 20 * 60, label: '8 PM' },
]

const noteToneClasses: Record<NoteTone, string> = {
  yellow: 'bg-note-yellow text-ink',
  pink: 'bg-note-pink text-ink',
  blue: 'bg-blue-100 text-navy',
  mint: 'bg-mint-100 text-ink',
  next: 'border-2 border-dashed border-primary-strong bg-white text-ink',
}

const formatClock = (date: Date) => date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** Where a time of day sits along the strip, as a percentage */
const stripPercent = (minutes: number) =>
  ((Math.min(Math.max(minutes, DAY_START), DAY_END) - DAY_START) / (DAY_END - DAY_START)) * 100

function FridgeTimeline({ now }: { now: Date }) {
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const nowLabel = formatClock(now)

  return (
    <div aria-labelledby="fridge-title" role="group" className="flex w-full flex-col gap-6">
      <h2 id="fridge-title" className="sr-only">
        A sample family day on the fridge, from 8 AM to 8 PM
      </h2>
      <FridgeStrip nowMinutes={nowMinutes} nowLabel={nowLabel} />
      <FridgeList nowMinutes={nowMinutes} nowLabel={nowLabel} />
      <p className="text-center text-base font-semibold text-ink-muted xl:text-left">
        A sample day with illustrative information.
      </p>
    </div>
  )
}

/** Wide screens: notes stuck above and below a horizontal strip at their times. */
function FridgeStrip({ nowMinutes, nowLabel }: { nowMinutes: number; nowLabel: string }) {
  return (
    <div className="hidden xl:block">
      <div className="relative">
        <div className="h-60" />
        <div className="relative h-3.5 rounded-full bg-mint-200">
          {/* One list in time order; each note is stuck above or below the strip */}
          <ol>
            {fridgeNotes.map((note) => (
              <li
                key={note.minutes}
                style={{ left: `${stripPercent(note.minutes)}%` }}
                className={cn(
                  'absolute z-10 flex -translate-x-6.25 flex-col items-start',
                  note.side === 'top' ? 'bottom-full' : 'top-full flex-col-reverse',
                )}
              >
                <NoteCard note={note} className="w-52" />
                <span aria-hidden="true" className="ml-6 h-12 w-0.5 bg-mint-300" />
              </li>
            ))}
          </ol>
          <ul aria-label="Doses">
            {fridgeDoses.map((dose) => (
              <li
                key={dose.minutes}
                style={{ left: `${stripPercent(dose.minutes)}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
              >
                <DoseMarker taken={dose.taken} />
                <span className="sr-only">
                  {dose.label} dose, {dose.taken ? 'taken' : 'coming up'}
                </span>
              </li>
            ))}
          </ul>
          <NowMarker nowMinutes={nowMinutes} nowLabel={nowLabel} />
        </div>
        <div className="relative h-64">
          <ul aria-hidden="true">
            {hourLabels.map((hour, index) => (
              <li
                key={hour.minutes}
                style={{ left: `${stripPercent(hour.minutes)}%` }}
                className={cn(
                  'absolute top-2 text-base font-bold whitespace-nowrap text-ink-muted',
                  index === 0 ? '' : index === hourLabels.length - 1 ? '-translate-x-full' : '-translate-x-1/2',
                )}
              >
                {hour.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ul aria-hidden="true" className="flex flex-wrap items-center gap-x-8 gap-y-3 text-base font-bold text-ink">
        <li className="flex items-center gap-2.5">
          <DoseMarker taken />
          Dose taken
        </li>
        <li className="flex items-center gap-2.5">
          <DoseMarker taken={false} />
          Coming up
        </li>
        <li className="flex items-center gap-2.5">
          <span className="size-5 rounded-full bg-cobalt" />
          Now
        </li>
      </ul>
    </div>
  )
}

function NowMarker({ nowMinutes, nowLabel }: { nowMinutes: number; nowLabel: string }) {
  return (
    <div
      style={{ left: `${stripPercent(nowMinutes)}%` }}
      className="absolute top-1/2 z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
    >
      <span className="absolute bottom-full mb-3 rounded-full bg-cobalt px-3 py-0.5 text-base font-extrabold text-white">
        Now<span className="sr-only">, {nowLabel}</span>
      </span>
      <span aria-hidden="true" className="size-8 rounded-full border-4 border-white bg-cobalt shadow-card" />
    </div>
  )
}

function DoseMarker({ taken }: { taken: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'block h-3.5 w-6 rounded-full border-2 border-primary-strong',
        taken ? 'bg-primary-strong' : 'bg-white',
      )}
    />
  )
}

/** Small screens: the same notes as a vertical list, with "Now" placed among them. */
function FridgeList({ nowMinutes, nowLabel }: { nowMinutes: number; nowLabel: string }) {
  const nextIndex = fridgeNotes.findIndex((note) => note.minutes > nowMinutes)
  const nowIndex = nextIndex === -1 ? fridgeNotes.length : nextIndex

  const items = fridgeNotes.map((note) => (
    <li key={note.minutes} className="relative">
      <span
        aria-hidden="true"
        className="absolute top-7 -left-8 size-4 -translate-x-1/2 rounded-full border-2 border-primary-strong bg-white"
      />
      <NoteCard note={note} inline />
    </li>
  ))
  items.splice(
    nowIndex,
    0,
    <li key="now" className="relative flex items-center gap-3">
      <span
        aria-hidden="true"
        className="absolute top-1/2 -left-8 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-cobalt"
      />
      <span className="rounded-full bg-cobalt px-3 py-1 text-base font-extrabold text-white">Now · {nowLabel}</span>
      <span aria-hidden="true" className="h-0.5 flex-1 bg-cobalt/30" />
    </li>,
  )

  return (
    <ol className="relative mx-auto flex w-full max-w-xl flex-col gap-5 pl-10 xl:hidden">
      <span aria-hidden="true" className="absolute top-0 bottom-0 left-2 w-1.5 rounded-full bg-mint-200" />
      {items}
    </ol>
  )
}

function NoteCard({ note, inline = false, className }: { note: FridgeNote; inline?: boolean; className?: string }) {
  const tilt = note.side === 'top' ? '-rotate-1' : 'rotate-1'
  return (
    <div
      className={cn(
        'relative flex flex-col gap-1.5 rounded-brand p-5 shadow-card',
        inline ? '' : cn('pt-7', tilt),
        noteToneClasses[note.tone],
        className,
      )}
    >
      {inline ? (
        <div className="flex items-center gap-3">
          <Avatar initials={note.initials} tone={note.avatar} size="sm" />
          <p className="text-body-xl leading-snug font-bold">{note.meta}</p>
        </div>
      ) : (
        <>
          <Avatar
            initials={note.initials}
            tone={note.avatar}
            size="sm"
            className="absolute -top-4 left-1/2 -translate-x-1/2 border-2 border-white"
          />
          <p className="text-body-xl leading-snug font-bold">{note.meta}</p>
        </>
      )}
      <p className="text-body-xl leading-snug font-semibold">{note.text}</p>
    </div>
  )
}

function CarePrinciples() {
  return (
    <section aria-label="What CareCapsule offers" className="bg-mint-100">
      <Container className="lg:px-35">
        <ul className="flex flex-col gap-4 py-6 sm:flex-row sm:flex-wrap sm:justify-between">
          {principles.map((principle) => (
            <li key={principle.label} className="flex items-center gap-3 text-body font-bold text-cobalt">
              <Icon src={principle.icon} />
              {principle.label}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}

function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-4">
      <Container className="flex flex-col gap-12 py-16 lg:px-gutter lg:py-section">
        <SectionHeading
          id="features-title"
          eyebrow="Less to keep in your head"
          title="The everyday details, cared for."
          description="From the first reminder to the last check-in, find a gentler way to keep your family connected."
        />
        <ul className="grid gap-6 lg:grid-cols-3">
          {features.map((feature) => {
            const isBlue = feature.tone === 'cornflower'
            return (
              <li key={feature.title} className="flex">
                <Card tone={feature.tone} className="w-full gap-5">
                  <IconBadge shape="tile" tone={isBlue ? 'mint-strong' : 'mint'} className="size-13">
                    <Icon src={feature.icon} />
                  </IconBadge>
                  <h3 className={cn('text-title font-extrabold', isBlue ? 'text-cornflower-700' : 'text-primary')}>
                    {feature.title}
                  </h3>
                  <p className={cn('text-body font-semibold', isBlue ? 'text-cornflower-700' : 'text-primary')}>
                    {feature.body}
                  </p>
                </Card>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}

function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-it-works-title" className="scroll-mt-4 bg-mint-50">
      <Container className="flex flex-col gap-14 py-16 lg:px-30 lg:py-section">
        <SectionHeading
          id="how-it-works-title"
          eyebrow="A simple start"
          eyebrowTone="mint-strong"
          title="A family space in three little steps."
          description="You don't have to figure it all out at once. Start together, then build a routine that feels like yours."
        />
        <ol className="grid gap-10 md:grid-cols-3 md:gap-16">
          {steps.map((step, index) => (
            <li key={step.title} className="flex flex-col items-start gap-3.5">
              <IconBadge tone="primary" className="size-12 text-title font-extrabold">
                {String(index + 1).padStart(2, '0')}
              </IconBadge>
              <h3 className="text-title font-extrabold text-primary">{step.title}</h3>
              <p className="text-body font-semibold text-primary">{step.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  )
}

function SharedOverview() {
  return (
    <section aria-labelledby="overview-title">
      <Container className="flex flex-col gap-12 py-16 lg:flex-row lg:items-center lg:gap-20 lg:px-25 lg:py-22">
        <Card shadow="card" className="w-full gap-5 lg:flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-title font-extrabold text-ink">A little look at today</h3>
            <Chip variant="tag">Morgan family</Chip>
          </div>
          <ul className="flex flex-col gap-5">
            {scheduleItems.map((item) => (
              <li
                key={item.title}
                className={cn('flex items-center gap-3.5 rounded-tile p-4', item.done ? 'bg-mint-50' : 'bg-mist-50')}
              >
                <Avatar initials={item.initials} tone={item.done ? 'mint-strong' : 'mist'} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-label font-bold text-ink">{item.title}</p>
                  <p className="text-caption font-semibold text-primary">{item.status}</p>
                </div>
                <Icon src={item.done ? circleCheckIcon : clockIcon} />
              </li>
            ))}
          </ul>
          <p className="text-micro font-semibold text-ink-faint">A preview with illustrative sample information.</p>
        </Card>

        <div className="flex flex-col items-start gap-6 lg:flex-1">
          <Chip>Together, even from afar</Chip>
          <h2
            id="overview-title"
            className="text-title-lg leading-[1.15] font-extrabold text-ink sm:text-headline sm:leading-[1.15]"
          >
            Less "did you remember?" <br className="hidden sm:inline" />
            More "how are you?"
          </h2>
          <p className="text-body-lg leading-[1.75] font-semibold text-ink-muted">
            Stay close without hovering. See what's been checked off, what's next, and how everyone is feeling —
            wherever the day takes you.
          </p>
          <ButtonLink href="/join" icon={<Icon src={arrowRightIcon} />}>
            Make space for your family
          </ButtonLink>
        </div>
      </Container>
    </section>
  )
}

function Privacy() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-title"
      className="scroll-mt-4 border-y border-cornflower-300 bg-cornflower-50"
    >
      <Container className="flex flex-col items-start gap-6 py-12 md:flex-row md:items-center md:gap-10 lg:px-30">
        <IconBadge tone="cornflower" className="size-16">
          <Icon src={circleXIcon} />
        </IconBadge>
        <div className="flex flex-1 flex-col gap-3 text-cornflower-700">
          <h2 id="privacy-title" className="text-title font-extrabold sm:text-title-lg">
            Your family's space. Your family's choice.
          </h2>
          <p className="text-body font-semibold">
            Family coordinators approve every request to join. You choose what to share. CareCapsule organizes
            information — it doesn't replace advice from your doctor or pharmacist.
          </p>
        </div>
        {/* No privacy page yet */}
        <p className="shrink-0 text-label font-bold text-cobalt">Our approach to privacy ↗</p>
      </Container>
    </section>
  )
}

function FamilyPerspective() {
  return (
    <section aria-label="The feeling behind CareCapsule">
      <Container className="flex flex-col items-center gap-6 py-16 text-center lg:px-60 lg:py-section">
        <IconBadge className="size-14">
          <Icon src={quoteIcon} />
        </IconBadge>
        <figure className="flex flex-col items-center gap-6">
          <blockquote className="text-lead leading-[1.5] font-bold text-primary sm:text-quote">
            "It's not about keeping track of each other. <br className="hidden md:inline" />
            It's about knowing we're there for each other."
          </blockquote>
          <figcaption className="text-label font-semibold text-primary">The feeling behind CareCapsule</figcaption>
        </figure>
      </Container>
    </section>
  )
}

function Faq() {
  return (
    <section aria-labelledby="faq-title">
      <Container className="flex flex-col gap-8 py-16 lg:flex-row lg:gap-25 lg:px-30 lg:py-18">
        <div className="flex flex-col items-start gap-4 lg:w-87.5 lg:shrink-0">
          <Chip>A few things to know</Chip>
          <h2 id="faq-title" className="text-title-lg font-extrabold text-primary sm:text-headline-sm">
            A little clarity, <br className="hidden sm:inline" />
            before you begin.
          </h2>
          {/* No help/contact page yet */}
          <p className="text-label font-bold text-cobalt">Questions? We're here to help ↗</p>
        </div>
        <div className="flex-1">
          <Accordion>
            {faqs.map((faq) => (
              <AccordionItem key={faq.question} title={faq.question} defaultOpen>
                {faq.answer}
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
    </section>
  )
}

function GetStarted() {
  return (
    <section
      aria-labelledby="get-started-title"
      className="bg-linear-[164.5deg,var(--color-primary)_25%,var(--color-primary-soft)_75%]"
    >
      <Container className="flex flex-col items-center gap-6 py-16 text-center lg:px-30 lg:py-section">
        <h2 id="get-started-title" className="text-quote leading-[1.2] font-extrabold text-white sm:text-headline-lg">
          A little more connected. <br />A little less worried.
        </h2>
        <p className="text-body-lg leading-normal font-semibold text-white">
          Start a shared routine that makes care feel a little lighter.
        </p>
        <ButtonLink href="/join" variant="inverse" size="xl" icon={<Icon src={arrowRightTealIcon} />}>
          Create your family space
        </ButtonLink>
      </Container>
    </section>
  )
}
