import type { ReactNode } from 'react'
import Container from './ui/Container'
import Eyebrow from './ui/Eyebrow'

/** A plain reading page on the public site (Help, Privacy, Terms): heading, intro, then sections. */
export default function ProsePage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string
  title: string
  intro: ReactNode
  children: ReactNode
}) {
  return (
    <Container className="flex max-w-200 flex-col gap-12 py-12 lg:py-16">
      <div className="flex flex-col gap-4">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="text-headline-sm font-extrabold text-ink">{title}</h1>
        <div className="text-body-lg leading-[1.7] font-semibold text-ink-muted">{intro}</div>
      </div>
      {children}
    </Container>
  )
}

/** One titled section of a ProsePage. */
export function ProseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title-lg font-extrabold text-ink">{title}</h2>
      <div className="flex flex-col gap-3 text-body-lg leading-[1.7] font-semibold text-ink">{children}</div>
    </section>
  )
}

/** The note on every legal page that this is a student project. */
export function StudentProjectNote() {
  return (
    <p className="rounded-notice border-2 border-warn-400 bg-warn-50 p-5 text-body-lg leading-[1.6] font-bold text-warn-800">
      CareCapsule is a student project, not a real medical service. Please don't enter real medical information:
      use made-up names and medications instead.
    </p>
  )
}
