// The classes that place the page next to the navigation, per layout. Shared by the
// real shell and the launch shell so the first paint and the loaded app line up exactly.
export const contentPad = (layout) =>
  layout === 'sidebar' ? 'pl-60' : layout === 'rail' ? 'pl-20' : undefined

export const mainClass = (layout, { dock = true } = {}) =>
  layout === 'sidebar'
    ? 'mx-auto max-w-[84rem] px-8 pt-8 pb-16 xl:px-10'
    : layout === 'rail'
      ? 'mx-auto max-w-4xl px-6 pt-6 pb-16'
      : dock
        ? 'mx-auto max-w-3xl px-4 pt-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))]'
        : 'mx-auto max-w-3xl px-4 pt-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]'
