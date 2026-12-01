// Loads the icon renderer on demand (it pulls in the mascot image) and runs it.
export const syncAppIconLazy = () =>
  import('./appIcon').then((m) => m.syncAppIcon()).catch(() => {})
