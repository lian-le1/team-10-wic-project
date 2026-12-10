import { useState, useSyncExternalStore } from 'react'
import type { Member } from '../types/models'

/**
 * Family overview's large view and chosen person, remembered on this device.
 * The large view is a shared store because AppLayout hides the sidebar for it.
 */

const LARGE_VIEW_KEY = 'carecapsule:large-view'
const listeners = new Set<() => void>()

function readLargeView() {
  try {
    return localStorage.getItem(LARGE_VIEW_KEY) === 'on'
  } catch {
    return false
  }
}

let largeView = readLargeView()

export function setLargeView(on: boolean) {
  largeView = on
  try {
    if (on) localStorage.setItem(LARGE_VIEW_KEY, 'on')
    else localStorage.removeItem(LARGE_VIEW_KEY)
  } catch {
    // Private browsing can refuse storage; the setting still holds until the page closes
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Whether Family overview shows the large view (big dose cards, no sidebar). */
export function useLargeView() {
  return useSyncExternalStore(subscribe, () => largeView)
}

/** 'all' for everyone, or a member id */
export type PersonChoice = string

/** The person chosen on Family overview, per family; 'all' until someone is picked. */
export function useChosenPerson(familyId: string, members: Member[]) {
  const storageKey = `carecapsule:overview-person:${familyId}`
  const [picked, setPicked] = useState(() => {
    try {
      return localStorage.getItem(storageKey)
    } catch {
      return null
    }
  })
  const person: PersonChoice = members.some((m) => m.id === picked) ? picked! : 'all'
  const choose = (id: PersonChoice) => {
    setPicked(id)
    try {
      localStorage.setItem(storageKey, id)
    } catch {
      // As above: the choice still holds until the page closes
    }
  }
  return [person, choose] as const
}
