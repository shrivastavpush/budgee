import { createContext, useContext } from 'react'

// Provided by AppShell: lets any page open the quick-add dialog and refetch after a change.
export const ShellContext = createContext({
  openQuickAdd: () => {},
  refreshKey: 0,
})

export const useShell = () => useContext(ShellContext)
