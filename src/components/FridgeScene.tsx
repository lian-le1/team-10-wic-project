import { cn } from '../lib/cn'
import Avatar from './ui/Avatar'

/**
 * A small fridge door for the Join and Sign in screens, matching the Welcome hero:
 * three check-in notes from Dad, Mum and Leo stuck above a magnetic strip, with
 * their magnets and a "Now" marker. Purely decorative, so screen readers skip it.
 */
const notes = [
  {
    meta: '8:05 AM · Dad',
    initials: 'DM',
    avatar: 'primary',
    text: 'Morning pills taken. Feeling good!',
    tone: 'bg-note-yellow text-ink',
  },
  {
    meta: '12:00 PM · Mum',
    initials: 'OM',
    avatar: 'dusk',
    text: 'Iron taken with lunch',
    tone: 'bg-note-pink text-ink',
  },
  {
    meta: '1:25 PM · Leo',
    initials: 'LM',
    avatar: 'cobalt',
    text: "Grabbing Dad's refill on my way home",
    tone: 'bg-blue-100 text-navy',
  },
] as const

export default function FridgeScene({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('relative overflow-hidden rounded-card border border-mint-line bg-white px-4 pt-8 pb-6', className)}
    >
      {/* The fridge door's handle */}
      <span className="absolute top-6 right-3 h-24 w-1.5 rounded-full bg-mint-200" />

      <ol className="grid grid-cols-3 gap-2.5 pr-3">
        {notes.map((note) => (
          <li key={note.meta} className="flex flex-col items-center">
            <div className={cn('relative flex w-full flex-1 flex-col gap-1 rounded-brand px-2.5 pt-6 pb-3 shadow-card', note.tone)}>
              <Avatar
                initials={note.initials}
                tone={note.avatar}
                size="sm"
                className="absolute -top-4 left-1/2 -translate-x-1/2 border-2 border-white"
              />
              <p className="text-base leading-snug font-extrabold">{note.meta}</p>
              <p className="text-base leading-snug font-semibold">{note.text}</p>
            </div>
            <span className="h-6 w-0.5 shrink-0 bg-mint-300" />
          </li>
        ))}
      </ol>

      {/* The magnetic strip: a taken dose under each note, then "Now" */}
      <div className="relative mr-3 h-3.5 rounded-full bg-mint-200">
        {['16.67%', '50%', '83.33%'].map((left) => (
          <span
            key={left}
            style={{ left }}
            className="absolute top-1/2 block h-3.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-primary"
          />
        ))}
        <span className="absolute top-1/2 left-[96%] z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
          <span className="size-6 rounded-full border-4 border-white bg-cobalt shadow-card" />
          <span className="absolute top-full mt-2 rounded-full bg-cobalt px-3 py-0.5 text-base font-extrabold text-white">
            Now
          </span>
        </span>
      </div>
      <div className="h-10" />
    </div>
  )
}
