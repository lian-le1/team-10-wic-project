import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { Button } from '../components/ui/Button'
import { ErrorState, LoadingState } from '../components/ui/QueryState'
import { useCurrentFamily } from '../hooks/useCurrentFamily'
import { useMedications } from '../hooks/useMedications'
import { useNow } from '../hooks/useNow'
import { cn } from '../lib/cn'
import { doseHistory, HISTORY_DAYS, historyStart } from '../lib/doseHistory'
import { fullName } from '../lib/family'
import { isActiveMedication, MISSED_AFTER_MINUTES, scheduleLabel, type MedicationData } from '../lib/medications'
import { createSummaryPdf, summaryFileName } from '../lib/summaryPdf'
import type { Member } from '../types/models'

/**
 * One person's medications, recent doses, issues to discuss and care contacts,
 * laid out to print on letter paper. "Download PDF" builds the same summary as a PDF file
 * (src/lib/summaryPdf.ts), downloads it and opens it in a new tab.
 * It sits outside AppLayout so there's no sidebar to hide; the buttons are print:hidden.
 */

const longDate = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const shortDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

const linkClasses =
  'rounded-sm text-label font-bold text-primary-deep underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary'

export default function DoctorVisitSummaryPage() {
  const { memberId } = useParams()
  const { members } = useCurrentFamily()
  const { data, isPending, refetch } = useMedications()
  const now = useNow()
  const member = members.find((m) => m.id === memberId)

  // The print dialog suggests this as the PDF's file name
  const title = member && `Doctor-visit summary – ${fullName(member)} – ${shortDate(now)}`
  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = title
    return () => {
      document.title = previous
    }
  }, [title])

  return (
    <div className="print-plain min-h-screen bg-canvas px-4 py-6 sm:px-8 sm:py-10 print:min-h-0 print:p-0">
      <div className="mx-auto flex max-w-4xl flex-col gap-5 print:max-w-none">
        <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
          <Link to={member ? `/medications?member=${member.id}` : '/medications'} className={linkClasses}>
            <span aria-hidden="true">← </span>Back to Medication inventory
          </Link>
          {member && data && (
            <div className="flex flex-wrap items-center gap-3">
              <Button size="md" variant="quiet" onClick={() => window.print()}>
                Print
              </Button>
              <DownloadPdfButton data={data} member={member} now={now} />
            </div>
          )}
        </div>

        <article className="flex flex-col gap-7 rounded-card bg-white p-6 text-body text-ink shadow-card sm:p-10 print:gap-5 print:rounded-none print:p-0 print:text-label print:shadow-none">
          {!member ? (
            <ErrorState message="That family member wasn't found. Go back and pick someone from the inventory." />
          ) : !data ? (
            isPending ? (
              <LoadingState label="Loading the summary…" />
            ) : (
              <ErrorState
                message="We couldn't load the summary. Check your connection."
                onRetry={() => void refetch()}
              />
            )
          ) : (
            <Summary data={data} member={member} now={now} />
          )}
        </article>
      </div>
    </div>
  )
}

type PdfStatus = 'idle' | 'working' | 'done' | 'failed'

/**
 * Downloads the summary as a PDF and opens it in a new tab. The tab is opened straight away, while
 * the click still counts, so pop-up blockers allow it; it shows the PDF once it's ready.
 */
function DownloadPdfButton({ data, member, now }: { data: MedicationData; member: Member; now: Date }) {
  const [status, setStatus] = useState<PdfStatus>('idle')

  async function download() {
    setStatus('working')
    const tab = window.open('', '_blank')
    tab?.document.write('<title>Preparing your PDF…</title><p style="font:18px system-ui;padding:24px">Preparing your PDF…</p>')
    try {
      const blob = await createSummaryPdf(data, member, now)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = summaryFileName(member, now)
      document.body.appendChild(link)
      link.click()
      link.remove()
      if (tab) tab.location.href = url
      // The open tab keeps its copy; free the link after the download has started
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus('done')
    } catch {
      tab?.close()
      setStatus('failed')
    }
  }

  return (
    <>
      <Button size="md" onClick={() => void download()} disabled={status === 'working'}>
        {status === 'working' ? 'Preparing PDF…' : 'Download PDF'}
      </Button>
      <p role="status" className="w-full text-label font-semibold text-ink-soft empty:hidden sm:w-auto">
        {status === 'done'
          ? 'PDF downloaded and opened in a new tab.'
          : status === 'failed'
            ? "We couldn't make the PDF. Try again, or use Print."
            : ''}
      </p>
    </>
  )
}

function Summary({ data, member, now }: { data: MedicationData; member: Member; now: Date }) {
  const medications = data.medications.filter((m) => m.memberId === member.id)
  const current = medications.filter(isActiveMedication)
  const history = doseHistory(data, now)
  const withHistory = medications.filter((m) => history.has(m.id))
  const notes = data.healthNotes.filter((n) => n.memberId === member.id)
  const contacts = data.careContacts.filter((c) => c.memberIds.includes(member.id))

  return (
    <>
      <header className="flex flex-col gap-2 border-b-2 border-ink pb-5 print:pb-3">
        <p className="text-label font-bold tracking-wide text-ink-soft uppercase">Doctor-visit summary</p>
        <h1 className="text-headline-xs font-extrabold text-ink print:text-title-lg">
          {fullName(member)}
          {member.relationship && <span className="font-semibold text-ink-soft"> ({member.relationship})</span>}
        </h1>
        <p className="font-semibold text-ink">Prepared {longDate(now)}</p>
      </header>

      <Section title="Current medications">
        {current.length === 0 ? (
          <p>No current medications recorded.</p>
        ) : (
          <Table head={['Medication', 'Dose', 'Schedule', 'Label directions']}>
            {current.map((m) => (
              <tr key={m.id}>
                <Cell>
                  <span className="font-bold">{m.name}</span>
                  <br />
                  {[m.strength, m.form].filter(Boolean).join(' ')}
                </Cell>
                <Cell>{[m.dose, m.route].filter(Boolean).join(', ') || 'Not recorded'}</Cell>
                <Cell>{scheduleLabel(data, m)}</Cell>
                <Cell>{m.label || 'Not recorded'}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title={`Doses in the last ${HISTORY_DAYS} days`}>
        <p className="text-ink-soft">
          {shortDate(historyStart(now))} to {shortDate(now)}, from doses logged in CareCapsule. "Late" means logged
          more than {MISSED_AFTER_MINUTES} minutes after the scheduled time; "missed" means not logged by then. A dose
          that wasn't logged may still have been taken.
        </p>
        {withHistory.length === 0 ? (
          <p>No scheduled doses in this period.</p>
        ) : (
          <Table head={['Medication', 'Scheduled', 'On time', 'Late', 'Missed']} numeric>
            {withHistory.map((m) => {
              const counts = history.get(m.id)!
              return (
                <tr key={m.id}>
                  <Cell>
                    <span className="font-bold">{m.name}</span> {m.strength}
                    {!isActiveMedication(m) && <span className="text-ink-soft"> (no longer current)</span>}
                  </Cell>
                  <Cell numeric>{counts.scheduled}</Cell>
                  <Cell numeric>{counts.onTime}</Cell>
                  <Cell numeric>{counts.late}</Cell>
                  <Cell numeric className={cn(counts.missed > 0 && 'font-extrabold text-danger-800')}>
                    {counts.missed}
                  </Cell>
                </tr>
              )
            })}
          </Table>
        )}
      </Section>

      <Section title="Issues to discuss">
        {notes.length === 0 ? (
          <p>No health notes saved.</p>
        ) : (
          <ul className="flex flex-col gap-3 print:gap-2">
            {notes.map((note) => {
              const medication = medications.find((m) => m.id === note.medicationId)
              return (
                <li key={note.id} className="break-inside-avoid border-l-4 border-mint-200 pl-3">
                  <p className="text-label font-bold text-ink-soft">
                    {shortDate(new Date(note.createdAt))}
                    {medication && ` · About ${medication.name}`}
                  </p>
                  <p className="leading-normal whitespace-pre-line">{note.text}</p>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Section title="Care contacts">
        {contacts.length === 0 ? (
          <p>No care contacts saved.</p>
        ) : (
          <Table head={['Name', 'Role', 'Phone']}>
            {contacts.map((c) => (
              <tr key={c.id}>
                <Cell className="font-bold">{c.name}</Cell>
                <Cell>{c.role || 'Not recorded'}</Cell>
                <Cell>{c.phone || 'Not recorded'}</Cell>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <p className="border-t border-mint-200 pt-4 text-label leading-normal text-ink-soft print:pt-2">
        Prepared by the family with CareCapsule. This is a record kept by family members, not medical advice; please
        confirm medications and directions with the pharmacist or care team.
      </p>
    </>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 print:gap-2">
      <h2 className="text-title font-extrabold text-ink print:break-after-avoid">{title}</h2>
      {children}
    </section>
  )
}

function Table({ head, numeric = false, children }: { head: string[]; numeric?: boolean; children: ReactNode }) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b-2 border-ink">
            {head.map((label, i) => (
              <th
                key={label}
                scope="col"
                className={cn('px-2 py-2 text-label font-extrabold first:pl-0', numeric && i > 0 && 'text-right')}
              >
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr]:break-inside-avoid [&_tr]:border-b [&_tr]:border-mint-200">{children}</tbody>
      </table>
    </div>
  )
}

function Cell({
  numeric = false,
  className,
  children,
}: {
  numeric?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <td
      className={cn(
        'px-2 py-2.5 align-top leading-normal first:pl-0 print:py-1.5',
        numeric && 'text-right tabular-nums',
        className,
      )}
    >
      {children}
    </td>
  )
}
