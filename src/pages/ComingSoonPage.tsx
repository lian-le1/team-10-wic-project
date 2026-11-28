import { ButtonLink } from '../components/ui/Button'
import Card from '../components/ui/Card'

/** Stand-in for logged-in screens that haven't been built yet, so the app navigation never dead-ends. */
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="px-5 py-8 md:p-10">
      <Card size="panel" className="max-w-xl items-start gap-4">
        <h1 className="text-title-lg font-extrabold text-ink">{title}</h1>
        <p className="text-label leading-[1.6] font-semibold text-ink-soft">
          This part of CareCapsule is on its way. For now, your family overview has today's schedule and check-ins.
        </p>
        <ButtonLink href="/family" size="md">
          Back to Family overview
        </ButtonLink>
      </Card>
    </div>
  )
}
