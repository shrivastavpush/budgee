import { useContext, useEffect, useRef, useState } from 'react'
import { ThemeContext } from '@/features/theme/context/ThemeContext'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise
const loadGoogle = () => {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => resolve(window.google)
    s.onerror = () => {
      scriptPromise = undefined // let a later visit try again
      reject(new Error('Google Sign-In could not load'))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

// Google's own button (required by their branding rules). Hidden unless
// VITE_GOOGLE_CLIENT_ID is set. `onCredential` receives the signed ID token, which the
// backend verifies; nothing from Google is trusted on the client.
const GoogleButton = ({ onCredential, text = 'continue_with' }) => {
  const box = useRef(null)
  const handler = useRef(onCredential)
  const { resolvedMode } = useContext(ThemeContext)
  // Google swaps its button for a "Continue as <name>" one once it knows the signed-in
  // account. Keep our skeleton up until that settles, then fade the final button in.
  const [readyKey, setReadyKey] = useState(null)
  const configKey = `${resolvedMode}:${text}`
  const ready = readyKey === configKey
  useEffect(() => {
    handler.current = onCredential
  })

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    let revealTimer
    let fallbackTimer
    loadGoogle()
      .then((google) => {
        if (cancelled || !box.current) return
        box.current.replaceChildren()
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: ({ credential }) => handler.current(credential),
          ux_mode: 'popup',
        })
        google.accounts.id.renderButton(box.current, {
          type: 'standard',
          theme: resolvedMode === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width: Math.min(box.current.clientWidth || 320, 400),
        })
        const reveal = () => {
          revealTimer = setTimeout(
            () => !cancelled && setReadyKey(configKey),
            900
          )
        }
        const frame = box.current.querySelector('iframe')
        if (frame) frame.addEventListener('load', reveal, { once: true })
        else reveal()
        // Never leave the skeleton up if the iframe never reports in.
        fallbackTimer = setTimeout(
          () => !cancelled && setReadyKey(configKey),
          3000
        )
      })
      .catch(() => {
        // Blocked or offline: email sign-in still works, so remove the loading state.
        if (!cancelled) setReadyKey(configKey)
      })
    return () => {
      cancelled = true
      clearTimeout(revealTimer)
      clearTimeout(fallbackTimer)
    }
  }, [configKey, resolvedMode, text])

  if (!CLIENT_ID) return null
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="relative min-h-11">
        {!ready && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 mx-auto flex min-h-11 w-full max-w-[400px] animate-pulse items-center gap-3 rounded-full border px-4 ${
              resolvedMode === 'dark'
                ? 'border-white/10 bg-[#131314]'
                : 'border-border bg-white'
            }`}
          >
            <span className="size-7 shrink-0 rounded-full bg-muted" />
            <span className="flex flex-1 flex-col gap-1.5">
              <span className="h-2.5 w-28 rounded-full bg-muted" />
              <span className="h-2 w-36 max-w-full rounded-full bg-muted" />
            </span>
            <span className="size-5 shrink-0 rounded-full bg-muted" />
          </div>
        )}
        <div
          ref={box}
          className={`flex min-h-11 justify-center overflow-hidden rounded-full transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </>
  )
}

export default GoogleButton
