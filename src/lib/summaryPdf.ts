import { doseHistory, HISTORY_DAYS, historyStart } from './doseHistory'
import { fullName } from './family'
import { isActiveMedication, MISSED_AFTER_MINUTES, scheduleLabel, type MedicationData } from './medications'
import type { Member } from '../types/models'

/**
 * Builds the Doctor-visit summary as a real PDF (selectable text, letter paper) with the same
 * content as DoctorVisitSummaryPage. jsPDF is loaded only when someone asks for a PDF.
 */

const longDate = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const shortDate = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// The PDF's built-in Helvetica covers Windows-1252 only: swap anything else (emoji, other scripts) for "?"
const WIN_ANSI_EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'
const pdfText = (text: string) =>
  [...text.normalize('NFC')]
    .map((char) => (char <= 'ÿ' || WIN_ANSI_EXTRAS.includes(char) ? char : '?'))
    .join('')

/** "doctor-visit-summary-david-morgan-2026-12-11.pdf" */
export function summaryFileName(member: Member, now: Date) {
  const slug = fullName(member)
    .normalize('NFD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  return `doctor-visit-summary-${slug || 'family-member'}-${day}.pdf`
}

export async function createSummaryPdf(data: MedicationData, member: Member, now: Date): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])

  const medications = data.medications.filter((m) => m.memberId === member.id)
  const current = medications.filter(isActiveMedication)
  const history = doseHistory(data, now)
  const withHistory = medications.filter((m) => history.has(m.id))
  const notes = data.healthNotes.filter((n) => n.memberId === member.id)
  const contacts = data.careContacts.filter((c) => c.memberIds.includes(member.id))

  const doc = new jsPDF({ unit: 'pt', format: 'letter' })
  const name = fullName(member)
  doc.setProperties({ title: pdfText(`Doctor-visit summary – ${name} – ${shortDate(now)}`), creator: 'CareCapsule' })

  const INK: [number, number, number] = [26, 61, 53]
  const SOFT: [number, number, number] = [74, 98, 92]
  const RULE: [number, number, number] = [190, 222, 212]
  const DANGER: [number, number, number] = [160, 32, 32]
  const margin = 54
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const width = pageWidth - margin * 2
  let y = margin

  const ensureRoom = (height: number) => {
    if (y + height > pageHeight - margin - 14) {
      doc.addPage()
      y = margin
    }
  }
  /** Short paragraphs (all of them, here) move to the next page whole instead of splitting */
  const paragraph = (text: string, { size = 10.5, color = INK, bold = false, gap = 6 } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const lines: string[] = doc.splitTextToSize(pdfText(text), width)
    const lineHeight = size * 1.35
    if (lines.length <= 6) ensureRoom(lines.length * lineHeight)
    for (const line of lines) {
      ensureRoom(lineHeight)
      doc.text(line, margin, y + size)
      y += lineHeight
    }
    y += gap
  }
  const heading = (text: string) => {
    ensureRoom(60)
    y += 10
    paragraph(text, { size: 14, bold: true, gap: 4 })
  }
  const table = (
    head: string[],
    body: string[][],
    { numericFrom, missedColumn, widths = [] }: { numericFrom?: number; missedColumn?: number; widths?: number[] } = {},
  ) => {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: margin + 20 },
      head: [head.map(pdfText)],
      body: body.map((row) => row.map(pdfText)),
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 10, textColor: INK, cellPadding: { top: 5, bottom: 5, left: 4, right: 4 } },
      headStyles: { fontStyle: 'bold', lineWidth: { bottom: 1.2 }, lineColor: INK },
      bodyStyles: { lineWidth: { bottom: 0.5 }, lineColor: RULE },
      columnStyles: Object.fromEntries(
        head.map((_, i) => [
          i,
          {
            ...(widths[i] ? { cellWidth: widths[i] } : {}),
            ...(numericFrom !== undefined && i >= numericFrom ? { halign: 'right' as const } : {}),
          },
        ]),
      ),
      didParseCell: (cell) => {
        if (cell.section === 'head' && numericFrom !== undefined && cell.column.index >= numericFrom) {
          cell.cell.styles.halign = 'right'
        }
        if (cell.section === 'body' && cell.column.index === 0) cell.cell.styles.fontStyle = 'bold'
        if (cell.section === 'body' && cell.column.index === missedColumn && Number(cell.cell.raw) > 0) {
          cell.cell.styles.fontStyle = 'bold'
          cell.cell.styles.textColor = DANGER
        }
      },
    })
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
  }

  // Header
  paragraph('DOCTOR-VISIT SUMMARY', { size: 10, bold: true, color: SOFT, gap: 2 })
  paragraph(member.relationship ? `${name} (${member.relationship})` : name, { size: 22, bold: true, gap: 2 })
  paragraph(`Prepared ${longDate(now)}`, { size: 11, gap: 8 })
  doc.setDrawColor(...INK)
  doc.setLineWidth(1.5)
  doc.line(margin, y, pageWidth - margin, y)
  y += 6

  heading('Current medications')
  if (current.length === 0) paragraph('No current medications recorded.')
  else
    table(
      ['Medication', 'Dose', 'Schedule', 'Label directions'],
      current.map((m) => [
        [m.name, [m.strength, m.form].filter(Boolean).join(' ')].filter(Boolean).join('\n'),
        [m.dose, m.route].filter(Boolean).join(', ') || 'Not recorded',
        scheduleLabel(data, m),
        m.label || 'Not recorded',
      ]),
      { widths: [120, 96, 118] },
    )

  heading(`Doses in the last ${HISTORY_DAYS} days`)
  paragraph(
    `${shortDate(historyStart(now))} to ${shortDate(now)}, from doses logged in CareCapsule. "Late" means logged more than ${MISSED_AFTER_MINUTES} minutes after the scheduled time; "missed" means not logged by then. A dose that wasn't logged may still have been taken.`,
    { size: 9.5, color: SOFT },
  )
  if (withHistory.length === 0) paragraph('No scheduled doses in this period.')
  else
    table(
      ['Medication', 'Scheduled', 'On time', 'Late', 'Missed'],
      withHistory.map((m) => {
        const counts = history.get(m.id)!
        const label = [m.name, m.strength].filter(Boolean).join(' ') + (isActiveMedication(m) ? '' : ' (no longer current)')
        return [label, counts.scheduled, counts.onTime, counts.late, counts.missed].map(String)
      }),
      { numericFrom: 1, missedColumn: 4 },
    )

  heading('Issues to discuss')
  if (notes.length === 0) paragraph('No health notes saved.')
  for (const note of notes) {
    const medication = medications.find((m) => m.id === note.medicationId)
    paragraph(`${shortDate(new Date(note.createdAt))}${medication ? ` · About ${medication.name}` : ''}`, {
      size: 9.5,
      bold: true,
      color: SOFT,
      gap: 0,
    })
    paragraph(note.text, { gap: 8 })
  }

  heading('Care contacts')
  if (contacts.length === 0) paragraph('No care contacts saved.')
  else table(['Name', 'Role', 'Phone'], contacts.map((c) => [c.name, c.role || 'Not recorded', c.phone || 'Not recorded']))

  y += 8
  paragraph(
    'Prepared by the family with CareCapsule. This is a record kept by family members, not medical advice; please confirm medications and directions with the pharmacist or care team.',
    { size: 9, color: SOFT },
  )

  // Footer on every page
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...SOFT)
    doc.text(pdfText(`${name} · ${shortDate(now)}`), margin, pageHeight - margin / 2)
    doc.text(`Page ${i} of ${pages}`, pageWidth - margin, pageHeight - margin / 2, { align: 'right' })
  }

  return doc.output('blob')
}
