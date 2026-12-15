import { useLayoutEffect } from 'react'
import { prefersReducedMotion } from '@/shared/motion'
import { LOCALE } from '@/shared/utils/locale.js'

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)' // ease-out with a soft landing

// Fade + rise (or grow) a list of elements, one after another.
const enter = (els, from, { duration = 600, stagger = 80, delay = 0 } = {}) =>
  els.forEach((el, i) =>
    el.animate(
      [
        from,
        'opacity' in from
          ? { opacity: 1, transform: 'none' }
          : { transform: 'none' },
      ],
      {
        duration,
        delay: delay + i * stagger,
        easing: EASE,
        fill: 'backwards', // holds the "from" look until its turn
      }
    )
  )

// In view, or already scrolled past (a fast flick must not leave content hidden).
const passed = (entry) =>
  entry.isIntersecting || entry.boundingClientRect.top < 0

const rise = (y) => ({ opacity: 0, transform: `translateY(${y}px)` })

// Landing page behaviour and motion with no animation library: a scroll listener for
// the nav highlight and floating button, IntersectionObserver for reveal-on-scroll and
// the Web Animations API for the rest.
export const useLandingMotion = (
  root,
  sectionIds,
  { onActive, onSticky, onFooter }
) => {
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const cleanups = []

    // Scroll-spy + sticky CTA are behaviour, not decoration: always on.
    const hero = el.querySelector('[data-hero]')
    const footer = el.querySelector('footer')
    let frame = 0
    const measure = () => {
      frame = 0
      const vh = window.innerHeight
      const line = vh * 0.45
      const active = sectionIds.find((id) => {
        const r = document.querySelector(id)?.getBoundingClientRect()
        return r && r.top <= line && r.bottom > line
      })
      onActive(active ?? '')
      if (hero) onSticky(hero.getBoundingClientRect().bottom <= vh * 0.2)
      if (footer) onFooter(footer.getBoundingClientRect().top <= vh)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    cleanups.push(() => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    })

    if (!prefersReducedMotion()) {
      // The h1 is the LCP element: it stays visible from first paint.
      enter([...el.querySelectorAll('[data-hero-sub] > *')], rise(16))
      enter([...el.querySelectorAll('[data-hero-mock]')], rise(32), {
        duration: 800,
        delay: 100,
      })
      enter(
        [...el.querySelectorAll('[data-bar]')],
        { transform: 'scaleY(0)' },
        { duration: 600, stagger: 50, delay: 500 }
      )

      // The hero amount counts up.
      const count = el.querySelector('[data-count]')
      if (count) {
        const start = performance.now() + 500
        const tick = (now) => {
          const t = Math.min(Math.max((now - start) / 1600, 0), 1)
          count.textContent = Math.round(
            35750 * (1 - (1 - t) ** 3)
          ).toLocaleString(LOCALE)
          if (t < 1) raf = requestAnimationFrame(tick)
        }
        let raf = requestAnimationFrame(tick)
        cleanups.push(() => cancelAnimationFrame(raf))
      }

      // Sections reveal once, as they scroll into view.
      const reveal = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!passed(entry)) return
            reveal.unobserve(entry.target)
            const kids = [...entry.target.querySelectorAll('[data-item]')]
            kids.forEach((k) => (k.style.opacity = ''))
            enter(kids, rise(24))
          }),
        { rootMargin: '0px 0px -15% 0px' }
      )
      el.querySelectorAll('[data-reveal]').forEach((group) => {
        group
          .querySelectorAll('[data-item]')
          .forEach((k) => (k.style.opacity = '0'))
        reveal.observe(group)
      })

      const fills = [...el.querySelectorAll('[data-fill]')]
      if (fills.length) {
        fills.forEach((f) => (f.style.transform = 'scaleX(0)'))
        const grow = new IntersectionObserver(
          ([entry]) => {
            if (!passed(entry)) return
            grow.disconnect()
            fills.forEach((f) => (f.style.transform = ''))
            enter(
              fills,
              { transform: 'scaleX(0)' },
              {
                duration: 900,
                stagger: 100,
              }
            )
          },
          { rootMargin: '0px 0px -10% 0px' }
        )
        grow.observe(fills[0].parentElement) // the track: a scaled-to-zero bar has no area to observe
        cleanups.push(() => grow.disconnect())
      }
      cleanups.push(() => reveal.disconnect())
    }

    return () => cleanups.forEach((fn) => fn())
  }, [root, sectionIds, onActive, onSticky, onFooter])
}
