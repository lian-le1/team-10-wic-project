import type { CalendarColor } from '../types/models'

/**
 * Each family member's color, derived from their calendar_color.
 *
 * - `shade` fills their round avatar "magnet" under white initials.
 * - `tint` is the background of their name tag, with `shade` as the tag's text.
 *
 * Both pairs must pass WCAG AA for normal text (4.5:1). The shade starts as a
 * darker version of the calendar color and is darkened further until white on
 * it and it on the tint both pass.
 */

/** The calendar colors as hex; they match the calendar dots in src/index.css. */
const baseHex: Record<CalendarColor, string> = {
  teal: '#1f7a68',
  dusk: '#54758b',
  bronze: '#8a693a',
  cornflower: '#69a1e4',
}

type Rgb = [number, number, number]

const AA = 4.5
const WHITE: Rgb = [255, 255, 255]

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`

/** Mix `rgb` toward `target`; amount 0 keeps it, 1 gives target. */
const mix = (rgb: Rgb, target: Rgb, amount: number) =>
  rgb.map((c, i) => c + (target[i] - c) * amount) as Rgb

function luminance(rgb: Rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: Rgb, b: Rgb) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

export type PersonColor = { shade: string; tint: string }

function derive(hex: string): PersonColor {
  const base = toRgb(hex)
  const tint = mix(base, WHITE, 0.85)
  // Start a little darker than the calendar color, then darken in small steps
  // until both the magnet (white on shade) and the tag (shade on tint) pass AA.
  let amount = 0.25
  let shade = mix(base, [0, 0, 0], amount)
  while ((contrastRatio(WHITE, shade) < AA || contrastRatio(shade, tint) < AA) && amount < 1) {
    amount += 0.02
    shade = mix(base, [0, 0, 0], amount)
  }
  return { shade: toHex(shade), tint: toHex(tint) }
}

const personColors = Object.fromEntries(
  Object.entries(baseHex).map(([name, hex]) => [name, derive(hex)]),
) as Record<CalendarColor, PersonColor>

export function personColor(color: CalendarColor): PersonColor {
  return personColors[color] ?? personColors.teal
}
