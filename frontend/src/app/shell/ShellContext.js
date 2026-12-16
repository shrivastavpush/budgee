import { createContext, useContext } from 'react'

// Provided by AppShell: lets any page open the quick-add dialog and refetch after a change.
export const ShellContext = createContext({
  openQuickAdd: () => {},
  refreshKey: 0,
  // A page that lists one kind of transaction sets it, so + opens that kind.
  setAddType: () => {},
  // The floating + runs this instead of the transaction dialog: { label, onClick }.
  fabAction: null,
  setFabAction: () => {},
})

export const useShell = () => useContext(ShellContext)
