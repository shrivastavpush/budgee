import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { notify } from '@/shared/utils/notify.js'
import { emitTx, newClientId, outbox, refreshCategories } from '@/shared/store'
import { invalidateTransactionData, useAction } from '@/shared/query'
import { api } from '@/shared/api'
import { capital } from '../actions'
import { KINDS } from '../kinds'
import { narrowing, patchLists } from '../cache'
import { payloadOf, validate } from '../payload'

// Add an income or expense (`kind`). Optimistic: the row appears at once in every
// open list (and the dialog can close), the request finishes in the background, and
// with no connection it is kept on the device and synced later (the outbox).
export const useAddTransaction = (kind) => {
  const qc = useQueryClient()
  const act = useAction()
  const { nameField, nameLabel, paths } = KINDS[kind]

  return useCallback(
    async (values) => {
      const problem = validate(values, nameField, nameLabel)
      if (problem) {
        notify.error(problem)
        return false
      }
      const tempId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const name = String(values[nameField]).trim()
      const row = {
        _id: tempId,
        [nameField]: name,
        name,
        type: kind,
        amount: Number(values.amount),
        date: values.date,
        ...(values.note && { note: values.note }),
        ...(values.groupId && { groupId: values.groupId }),
        pending: true,
      }
      // Only the first, unfiltered page can show a row that isn't confirmed yet.
      patchLists(qc, (data, { filters, page }) =>
        page !== 1 ||
        narrowing(filters) ||
        (filters.type && filters.type !== kind)
          ? data
          : { ...data, items: [row, ...data.items] }
      )
      const dropRow = () =>
        patchLists(qc, (data) => ({
          ...data,
          items: data.items.filter((t) => t._id !== tempId),
        }))

      const clientId = newClientId()
      const payload = { ...payloadOf(values, nameField), clientId }
      act(() => api.post(paths.add, payload), {
        success: `${capital(kind)} added`,
        silent: true,
      }).then(({ ok, error }) => {
        if (ok) {
          invalidateTransactionData()
          refreshCategories() // a new name becomes a category
          emitTx('settled', { kind })
        } else if (!error.response) {
          // No connection: keep it on this device and send it when we're back.
          outbox.add({ id: clientId, kind, url: paths.add, payload })
          patchLists(qc, (data) => ({
            ...data,
            items: data.items.map((t) =>
              t._id === tempId ? { ...t, queued: true } : t
            ),
          }))
          emitTx('queued', { kind, id: tempId })
          notify.info("Saved on this device. It will sync when you're online")
        } else {
          dropRow()
          notify.error(error, `Couldn't add ${kind}`)
        }
      })
      return true
    },
    [qc, act, kind, nameField, nameLabel, paths]
  )
}
