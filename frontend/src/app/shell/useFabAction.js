import { useEffect, useRef } from 'react'
import { useShell } from './ShellContext'

// A page whose "add" isn't a transaction (a recurring rule, a category, a trip) gives
// the floating + its own action while the page is on screen.
export const useFabAction = (label, onClick) => {
  const { setFabAction } = useShell()
  const latest = useRef(onClick)
  useEffect(() => {
    latest.current = onClick
  })
  useEffect(() => {
    setFabAction({ label, onClick: () => latest.current() })
    return () => setFabAction(null)
  }, [label, setFabAction])
}
