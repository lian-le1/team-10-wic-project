export type DayPart = 'morning' | 'afternoon' | 'evening'

export const dayPartOrder: DayPart[] = ['morning', 'afternoon', 'evening']

/** Morning is before 12 PM, Afternoon 12 to 5 PM, Evening from 5 PM. */
export function partOfDay(iso: string): DayPart {
  const hour = new Date(iso).getHours()
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
}

/**
 * Each part's name, hours and soft tint. On a tint, secondary text uses `text`
 * (the part's own dark color), since ink-soft fails AA there; `line` divides rows.
 */
export const dayParts: Record<DayPart, { name: string; range: string; tint: string; text: string; line: string }> = {
  morning: {
    name: 'Morning',
    range: 'before 12 PM',
    tint: 'bg-morning-50',
    text: 'text-morning-800',
    line: 'border-morning-800/20',
  },
  afternoon: {
    name: 'Afternoon',
    range: '12 to 5 PM',
    tint: 'bg-mint-50',
    text: 'text-primary-deep',
    line: 'border-primary-deep/20',
  },
  evening: {
    name: 'Evening',
    range: 'after 5 PM',
    tint: 'bg-evening-50',
    text: 'text-evening-800',
    line: 'border-evening-800/20',
  },
}
