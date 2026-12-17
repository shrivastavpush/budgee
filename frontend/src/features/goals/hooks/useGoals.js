import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys, patchCache, useAction } from '@/shared/query'
import { amountProblem } from '@/shared/utils/validation'
import { notify } from '@/shared/utils/notify.js'

// Savings goals: a target and how much has been set aside. Contributions live on the
// goal only (they are not income or expense).
export const useGoals = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.goals,
    queryFn: async () => (await api.get(API_PATHS.GOAL.LIST)).data?.items ?? [],
    meta: { failure: "Couldn't load your goals" },
  })

  // `optimistic` edits the list at once; a failure puts the old list back.
  const run = async (call, success, failure, optimistic) => {
    const undo = optimistic && patchCache(qc, keys.goals, optimistic)
    const { ok } = await act(call, { success, failure })
    if (!ok) undo?.()
    await qc.invalidateQueries({ queryKey: keys.goals })
    return ok
  }

  const invalid = (values) => {
    if (!String(values.name ?? '').trim()) return 'Give the goal a name'
    return amountProblem(values.target, 'target')
  }
  const body = ({ name, target, deadline }) => ({
    name: name.trim(),
    target,
    deadline: deadline || null,
  })

  const create = async (values) => {
    const problem = invalid(values)
    if (problem) return notify.error(problem) && false
    return run(
      () => api.post(API_PATHS.GOAL.CREATE, body(values)),
      'Goal added',
      "Couldn't add the goal"
    )
  }

  const update = async (id, values) => {
    const problem = invalid(values)
    if (problem) return notify.error(problem) && false
    return run(
      () => api.patch(API_PATHS.GOAL.UPDATE(id), body(values)),
      'Goal updated',
      "Couldn't update the goal"
    )
  }

  // Set money aside, or take some back. The saved figure moves at once.
  const move = async (id, amount, action) => {
    const problem = amountProblem(amount)
    if (problem) return notify.error(problem) && false
    const delta = (action === 'withdraw' ? -1 : 1) * Number(amount)
    return run(
      () => api.post(API_PATHS.GOAL.MOVE(id), { amount, action }),
      action === 'withdraw' ? 'Money taken out' : 'Money added to your goal',
      "Couldn't update the goal",
      (list) =>
        list.map((g) => (g.id === id ? { ...g, saved: g.saved + delta } : g))
    )
  }

  const remove = (id) =>
    run(
      () => api.delete(API_PATHS.GOAL.DELETE(id)),
      'Goal removed',
      "Couldn't remove the goal",
      (list) => list.filter((g) => g.id !== id)
    )

  return {
    goals: data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchGoals: useCallback(() => refetch(), [refetch]),
    create,
    update,
    move,
    remove,
  }
}
