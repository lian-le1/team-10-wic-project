/** Up to two initials from a name, e.g. "Emma Morgan" → "EM", "Morgan family" → "MF". */
export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
