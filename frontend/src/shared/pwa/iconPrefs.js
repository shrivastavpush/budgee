// Kept apart from appIcon.js so the heavy icon renderer can load lazily.
const KEY = 'budgee-icon-sync'

export const isIconSyncEnabled = () => localStorage.getItem(KEY) !== 'off'
export const setIconSyncEnabled = (on) =>
  localStorage.setItem(KEY, on ? 'on' : 'off')
