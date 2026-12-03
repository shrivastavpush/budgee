import { toast } from 'sonner'
import api from '@/shared/utils/apiClient'
import { API_PATHS } from '@/shared/utils/apiPaths'
import { clearDashboardCache } from '@/shared/utils/dashboardCache'
import { emitTx } from '@/shared/utils/txEvents'
import { errorMessage } from '@/shared/utils/errorMessage'

const TOAST_ID = 'import-job'
let running = false

const warnBeforeLeaving = (e) => {
  e.preventDefault()
  e.returnValue = ''
}

// Removes everything one import added, then refreshes the open pages.
const undoImport = async (batchId) => {
  toast.loading('Undoing the import…', { id: TOAST_ID, duration: Infinity })
  try {
    await api.delete(`${API_PATHS.IMPORT}/${batchId}`)
    clearDashboardCache()
    emitTx('settled', { kind: 'income' })
    emitTx('settled', { kind: 'expense' })
    toast.success('Import undone. Your data is back as it was.', {
      id: TOAST_ID,
      duration: 6000,
    })
  } catch (error) {
    toast.error(errorMessage(error, "Couldn't undo the import"), {
      id: TOAST_ID,
      duration: 8000,
    })
  }
}

const plural = (n) => `${n} transaction${n === 1 ? '' : 's'}`

// Saves an import in the background: it lives here, not in the dialog, so closing the
// dialog or moving to another page doesn't stop it. One live toast reports each stage
// (importing, then synced). Closing the app mid-way is the only thing that stops it,
// so the browser asks first. A retry is safe: rows already saved are skipped.
export const startImport = (file, type, count, edits = {}, mapping = {}) => {
  if (running) {
    toast.info('Another import is still running', { id: 'import-busy' })
    return
  }
  running = true
  window.addEventListener('beforeunload', warnBeforeLeaving)

  const form = new FormData()
  form.append('file', file)
  if (Object.keys(mapping).length)
    form.append('mapping', JSON.stringify(mapping))
  if (Object.keys(edits).length) form.append('edits', JSON.stringify(edits))
  toast.loading(`Importing ${plural(count)}… keep Budgee open`, {
    id: TOAST_ID,
    duration: Infinity,
  })

  api
    .post(`${API_PATHS.IMPORT}?mode=commit&type=${type}`, form)
    .then(({ data }) => {
      clearDashboardCache()
      emitTx('settled', { kind: 'income' }) // open pages refetch right away
      emitTx('settled', { kind: 'expense' })
      const left = data.duplicates + data.skippedCount
      toast.success(
        `Imported ${plural(data.imported)} and synced` +
          (left ? ` · ${left} left out (already added or unreadable)` : ''),
        {
          id: TOAST_ID,
          duration: 15000,
          action: data.batchId && {
            label: 'Undo',
            onClick: () => undoImport(data.batchId),
          },
        }
      )
    })
    .catch((error) => {
      console.error('Import failed', error)
      toast.error(errorMessage(error, "Couldn't import the file"), {
        id: TOAST_ID,
        duration: 10000,
        action: {
          label: 'Retry',
          onClick: () => {
            running = false
            startImport(file, type, count, edits, mapping)
          },
        },
      })
    })
    .finally(() => {
      running = false
      window.removeEventListener('beforeunload', warnBeforeLeaving)
    })
}
