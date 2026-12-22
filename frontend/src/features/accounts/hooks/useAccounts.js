import { useCallback } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, API_PATHS } from '@/shared/api'
import { keys, useAction } from '@/shared/query'
import { notify } from '@/shared/utils/notify.js'

// Accounts are balances you keep by hand (cash, bank, cards, loans). They feed the
// net-worth figure only; they are not linked to income or expenses.
const balanceProblem = (value) => {
  const text = String(value ?? '').trim()
  if (!text) return 'Enter the balance'
  const n = Number(text)
  if (!Number.isFinite(n)) return 'Enter the balance as a number, like 5000'
  if (n < 0) return 'Enter what you have or owe as a positive number'
  if (n > 1e9) return 'Balance can’t be more than ₹100 crore'
  return null
}

export const useAccounts = () => {
  const qc = useQueryClient()
  const act = useAction()
  const { data, isPending, error, refetch } = useQuery({
    queryKey: keys.accounts,
    queryFn: async () => (await api.get(API_PATHS.ACCOUNT.LIST)).data,
    meta: { failure: "Couldn't load your accounts" },
  })

  // Net worth over time; only useful once there are a couple of days of points.
  const trend = useQuery({
    queryKey: keys.accountHistory,
    enabled: data !== undefined, // after the list, which records today's point
    queryFn: async () =>
      (await api.get(API_PATHS.ACCOUNT.HISTORY, { params: { days: 90 } })).data
        ?.items ?? [],
  })

  const run = async (call, success, failure) => {
    const { ok } = await act(call, { success, failure })
    await qc.invalidateQueries({ queryKey: keys.accounts })
    return ok
  }

  const invalid = (v) =>
    !String(v.name ?? '').trim()
      ? 'Give the account a name'
      : balanceProblem(v.balance)
  const body = ({ name, kind, balance }) => ({
    name: name.trim(),
    kind,
    balance,
  })

  const create = async (values) => {
    const problem = invalid(values)
    if (problem) return notify.error(problem) && false
    return run(
      () => api.post(API_PATHS.ACCOUNT.CREATE, body(values)),
      'Account added',
      "Couldn't add the account"
    )
  }

  const update = async (id, values) => {
    const problem = invalid(values)
    if (problem) return notify.error(problem) && false
    return run(
      () => api.patch(API_PATHS.ACCOUNT.UPDATE(id), body(values)),
      'Account updated',
      "Couldn't update the account"
    )
  }

  const remove = (id) =>
    run(
      () => api.delete(API_PATHS.ACCOUNT.DELETE(id)),
      'Account removed',
      "Couldn't remove the account"
    )

  return {
    accounts: data?.items ?? [],
    assets: data?.assets ?? 0,
    liabilities: data?.liabilities ?? 0,
    netWorth: data?.netWorth ?? 0,
    history: trend.data ?? [],
    loading: isPending,
    error: data === undefined ? error : null,
    fetchAccounts: useCallback(() => refetch(), [refetch]),
    create,
    update,
    remove,
  }
}
