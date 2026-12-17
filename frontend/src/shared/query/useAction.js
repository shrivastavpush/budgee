import { useCallback } from 'react'
import { MutationObserver, useQueryClient } from '@tanstack/react-query'

/**
 * Runs a write through the query client's mutation cache, so the global
 * MutationCache toasts `meta.success` / `meta.failure` (see queryClient.js).
 *   const run = useAction()
 *   const { ok, data } = await run(() => api.post(...), { success, failure })
 * Never throws. Works after the calling component unmounts.
 */
export const useAction = () => {
  const qc = useQueryClient()
  return useCallback(
    async (mutationFn, meta) => {
      try {
        const data = await new MutationObserver(qc, {
          mutationFn,
          meta,
        }).mutate()
        return { ok: true, data }
      } catch (error) {
        return { ok: false, error }
      }
    },
    [qc]
  )
}

/**
 * Edit a cached list at once; returns a function that puts the old copy back.
 *   const undo = patchCache(qc, keys.budgets, (list) => list.filter(...))
 */
export const patchCache = (qc, key, update) => {
  const before = qc.getQueryData(key)
  if (before !== undefined) qc.setQueryData(key, update(before))
  return () => qc.setQueryData(key, before)
}
