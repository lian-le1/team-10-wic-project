import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent } from 'react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { familyKey } from './useFamilyQuery'

/** Every table here must be in the supabase_realtime publication (see supabase/migrations). */
const familyTables = [
  'family_members',
  'medications',
  'dose_schedules',
  'dose_logs',
  'check_ins',
  'health_notes',
  'nudges',
]

/**
 * Calls `onChange` shortly after rows in `tables` change, and each time the
 * connection is (re)established, since changes made while offline aren't replayed.
 * Changes arriving together cause one call.
 */
export function useTableChanges(tables: string[], onChange: () => void, filter?: string) {
  const changed = useEffectEvent(onChange)
  const tableList = tables.join(',')

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(() => changed(), 300)
    }

    // A fresh name each time: a channel that is still closing can't be reused
    const channel = supabase.channel(`changes-${Math.random().toString(36).slice(2)}`)
    for (const table of tableList.split(',')) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, schedule)
    }
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') schedule()
    })

    return () => {
      clearTimeout(timer)
      void supabase.removeChannel(channel)
    }
  }, [tableList, filter])
}

/** Reloads the family's data when anyone changes it. Used once, around the logged-in app. */
export function useLiveUpdates() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  useTableChanges(familyTables, () => void queryClient.invalidateQueries({ queryKey: familyKey(user!.id) }))
}
