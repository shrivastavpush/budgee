import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/ui/primitives/dialog'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/shared/ui/primitives/tabs'
import LoginForm from './LoginForm'
import SignUpForm from './SignUpForm'

const tabs = [
  { mode: 'login', label: 'Sign in' },
  { mode: 'signup', label: 'Sign up' },
]

// Radix handles focus trap / Esc / aria; GSAP handles the motion.
// Parent owns routing: mode comes from the URL, onClose navigates home.
const AuthModal = ({ mode, onModeChange, onClose }) => {
  // Radix mounts the content in a portal after first render, so track the
  // elements in state (callback refs) and animate once they exist.
  const [overlay, setOverlay] = useState(null)
  const [panel, setPanel] = useState(null)
  const pill = useRef(null)
  const closing = useRef(false)
  const firstRender = useRef(true)

  // Entrance
  useGSAP(
    () => {
      if (!panel || !overlay) return
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .from(overlay, { opacity: 0, duration: 0.3 })
        .from(
          panel,
          {
            y: 60,
            scale: 0.92,
            opacity: 0,
            duration: 0.55,
            ease: 'back.out(1.6)',
          },
          '<0.05'
        )
        .from(
          panel.querySelectorAll('[data-auth-item]'),
          { y: 18, opacity: 0, duration: 0.4, stagger: 0.06 },
          '-=0.25'
        )
    },
    { dependencies: [panel, overlay] }
  )

  // Tab switch: slide pill + re-stagger the form
  useEffect(() => {
    if (!panel) return
    const idx = tabs.findIndex((t) => t.mode === mode)
    gsap.to(pill.current, {
      xPercent: idx * 100,
      duration: firstRender.current ? 0 : 0.4,
      ease: 'power3.inOut',
    })
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    gsap.fromTo(
      panel.querySelectorAll('[data-auth-item]'),
      { y: 16, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power3.out' }
    )
  }, [mode, panel])

  // Animate out, then let the parent unmount us.
  const requestClose = () => {
    if (closing.current) return
    closing.current = true
    gsap
      .timeline({ onComplete: onClose })
      .to(panel, {
        y: 30,
        scale: 0.95,
        opacity: 0,
        duration: 0.25,
        ease: 'power2.in',
      })
      .to(overlay, { opacity: 0, duration: 0.2 }, '<')
  }

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent overlayRef={setOverlay} contentRef={setPanel}>
        <DialogTitle className="sr-only">
          {mode === 'login' ? 'Sign in' : 'Sign up'}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Sign in or create a Budgee account.
        </DialogDescription>

        <Tabs value={mode} onValueChange={onModeChange}>
          <TabsList className="mb-6 w-[calc(100%-2.5rem)]">
            <div
              ref={pill}
              aria-hidden="true"
              className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-card shadow"
            />
            {tabs.map((t) => (
              <TabsTrigger key={t.mode} value={t.mode}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="login">
            <LoginForm onSwitch={() => onModeChange('signup')} />
          </TabsContent>
          <TabsContent value="signup">
            <SignUpForm onSwitch={() => onModeChange('login')} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

export default AuthModal
