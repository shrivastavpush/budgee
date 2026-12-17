import { notify } from '@/shared/utils/notify.js'
import { haptic } from '@/shared/motion'
import { invalidateTransactionData } from '@/shared/query'
import { api } from '@/shared/api'

const UNDO_MS = 5000

export const capital = (text) => text[0].toUpperCase() + text.slice(1)

// Delete with Undo, the same everywhere a transaction can be removed: the caller has
// already hidden the row; the request goes out after the Undo window. Undo, or a
// failure, calls `onRestore` so the caller can bring the row back (usually a reload).
export const deleteWithUndo = ({ path, kind, onDeleted, onRestore }) => {
  let undone = false
  const timer = setTimeout(async () => {
    if (undone) return
    try {
      await api.delete(path)
      invalidateTransactionData()
      onDeleted()
    } catch (error) {
      console.error(`Error while deleting ${kind}`, error)
      notify.error(error, `Couldn't delete ${kind}. It has been restored.`)
      onRestore()
    }
  }, UNDO_MS)
  notify.neutral(`${capital(kind)} deleted`, {
    duration: UNDO_MS,
    action: {
      label: 'Undo',
      onClick: () => {
        haptic('success')
        undone = true
        clearTimeout(timer)
        onRestore()
      },
    },
  })
}
