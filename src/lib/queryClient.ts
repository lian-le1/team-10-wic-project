import { QueryClient } from '@tanstack/react-query'

/** One cache for the whole app. It's cleared on sign-out (see AuthProvider). */
export const queryClient = new QueryClient({
  defaultOptions: {
    // 'always': when offline, fail with an error message instead of waiting silently
    queries: { staleTime: 30_000, retry: 1, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
})
