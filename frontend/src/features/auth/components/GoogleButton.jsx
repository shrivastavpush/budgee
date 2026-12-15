import { useEffect, useRef, useState } from 'react'
import { notify } from '@/shared/utils/notify'
import Button from '@/shared/ui/Button'
import { IconSpinner } from '@/shared/utils/icons'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const SRC = 'https://accounts.google.com/gsi/client'

let scriptPromise
const loadGoogle = () => {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google)
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SRC
    script.async = true
    script.onload = () => resolve(window.google)
    script.onerror = () => {
      scriptPromise = undefined
      reject(new Error('Google Sign-In could not load'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

const GoogleMark = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 48 48"
    className="size-[18px] shrink-0"
  >
    <path
      fill="#4285F4"
      d="M43.6 24.5c0-1.6-.1-3.1-.4-4.6H24v8.7h11c-.5 2.8-2.1 5.2-4.4 6.8v5.6h7.1c4.2-3.9 6.6-9.6 6.6-16.5z"
    />
    <path
      fill="#34A853"
      d="M24 44c5.9 0 10.8-2 14.4-5.3l-7.1-5.6c-2 1.3-4.5 2.1-7.3 2.1-5.6 0-10.4-3.8-12.1-8.9H4.6v5.8C8.2 39.2 15.5 44 24 44z"
    />
    <path
      fill="#FBBC05"
      d="M11.9 26.3c-.4-1.3-.7-2.8-.7-4.3 0-1.5.3-3 .7-4.3v-5.8H4.6C3.1 14.9 2.2 18.3 2.2 22s.9 7.1 2.4 10.1z"
    />
    <path
      fill="#EA4335"
      d="M24 9.1c3.2 0 6.1 1.1 8.4 3.3l6.3-6.3C34.8 2.7 29.9 0 24 0 15.5 0 8.2 4.8 4.6 11.9l7.3 5.8C13.6 12.9 18.4 9.1 24 9.1z"
    />
  </svg>
)

const GoogleButton = ({ onCode }) => {
  const handler = useRef(onCode)
  const codeClient = useRef(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    handler.current = onCode
  }, [onCode])

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false

    loadGoogle()
      .then((google) => {
        if (cancelled) return
        codeClient.current = google.accounts.oauth2.initCodeClient({
          client_id: CLIENT_ID,
          scope: 'openid email profile',
          ux_mode: 'popup',
          callback: (response) => {
            if (cancelled) return
            if (!response.code) {
              setStatus('ready')
              notify.error('Google sign-in was not completed. Please try again')
              return
            }
            setStatus('busy')
            Promise.resolve(handler.current(response.code))
              .catch((error) =>
                notify.error(error, 'Google sign-in failed. Please try again')
              )
              .finally(() => {
                if (!cancelled) setStatus('ready')
              })
          },
          error_callback: (error) => {
            if (cancelled) return
            setStatus('ready')
            if (error?.type !== 'popup_closed') {
              notify.error('Google sign-in popup could not be opened')
            }
          },
        })
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
      codeClient.current = null
    }
  }, [])

  if (!CLIENT_ID) return null

  const handleClick = () => {
    if (status !== 'ready' || !codeClient.current) return
    setStatus('busy')
    try {
      codeClient.current.requestCode()
    } catch (error) {
      setStatus('ready')
      notify.error(error, 'Google sign-in failed. Please try again')
    }
  }

  return (
    <>
      <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <Button
        type="button"
        variant="outline"
        disabled={status !== 'ready'}
        aria-busy={status === 'loading' || status === 'busy'}
        onClick={handleClick}
        className="h-11 gap-2.5 rounded-control border-border bg-background text-foreground hover:bg-muted"
      >
        {status === 'busy' || status === 'loading' ? (
          <IconSpinner aria-hidden="true" className="animate-spin" />
        ) : status === 'ready' ? (
          <GoogleMark />
        ) : null}
        {status === 'error'
          ? 'Google sign-in unavailable'
          : 'Continue with Google'}
      </Button>
      {status === 'error' && (
        <p
          role="status"
          className="mt-2 text-center text-xs text-muted-foreground"
        >
          Could not load Google sign-in. Please refresh and try again.
        </p>
      )}
    </>
  )
}

export default GoogleButton
