import { toast } from 'sonner'
import { errorMessage } from './errorMessage'

// The only way the app talks to the user about the result of an action.
// success / info / error toasts share one look, and an identical message shown
// twice at once collapses into one toast (id = message).
const show = (kind, message, options) =>
  toast[kind](message, { id: message, ...options })

export const notify = {
  success: (message, options) => show('success', message, options),
  info: (message, options) => show('info', message, options),
  warning: (message, options) => show('warning', message, options),
  // Plain toast with no status icon (hints, undo prompts, update notices).
  neutral: (message, options) => toast(message, { id: message, ...options }),
  // Accepts a ready message or a thrown error (mapped by errorMessage).
  error: (errorOrMessage, fallback, options) =>
    show('error', errorMessage(errorOrMessage, fallback), options),
}

/**
 * Runs an async action with the standard feedback.
 *   const result = await act(() => axios.post(...), {
 *     success: 'Budget saved',          // optional toast
 *     failure: "Couldn't save budget",  // fallback text for the error toast
 *   })
 * Returns { ok: true, data } or { ok: false, error }. Never throws.
 */
export const act = async (action, { success, failure } = {}) => {
  try {
    const data = await action()
    if (success) notify.success(success)
    return { ok: true, data }
  } catch (error) {
    console.error(failure ?? 'Action failed', error)
    notify.error(error, failure)
    return { ok: false, error }
  }
}
