// True when the user asked the OS for less motion. CSS handles this with a media
// query; use this where JavaScript drives the movement (gsap scrolling).
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
