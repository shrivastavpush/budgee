import { useEffect, useRef } from 'react'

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
  useEffect(() => {
    handler.current = onCredential
  })

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false
    loadGoogle()
      .then((google) => {
        if (cancelled || !box.current) return
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: ({ credential }) => handler.current(credential),
          ux_mode: 'popup',
        })
        google.accounts.id.renderButton(box.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          logo_alignment: 'center',
          width: Math.min(box.current.clientWidth || 320, 400),
        })
      })
      .catch(() => {
        // Blocked or offline: email sign-in still works, so the button just stays empty.
      })
    return () => {
      cancelled = true
    }
  }, [text])

  if (!CLIENT_ID) return null
  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <div ref={box} className="flex min-h-11 justify-center" />
    </>
  )
}

export default GoogleButton
