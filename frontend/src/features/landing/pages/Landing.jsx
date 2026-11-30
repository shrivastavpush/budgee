import { useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import {
  LuArrowRight,
  FaGithub,
  HiOutlineMenu,
  HiOutlineX,
} from '../../../shared/utils/icons'
import { cn } from '../components/cn'
import { btn } from '../components/buttons'
import { FaqList } from '../components/Ui'
import Logo from '../../../shared/assets/Budgee.png'
import InstallButton from '@/shared/pwa/InstallButton'
import ThemeControls from '../../theme/components/ThemeControls'
import AuthModal from '../../auth/components/AuthModal'
import {
  CategoriesMock,
  ExportMock,
  HeroMock,
  TransactionsMock,
} from '../components/Mocks'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText, useGSAP)

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
]

const features = [
  {
    title: 'Every transaction, one clear list',
    text: 'Log income and expenses in seconds with categories and emoji. Edit or remove entries anytime, and page through your full history.',
    Mock: TransactionsMock,
  },
  {
    title: 'See where your money actually goes',
    text: 'A live balance overview plus 30-day income and expense trends turn raw entries into patterns you can act on.',
    Mock: CategoriesMock,
  },
  {
    title: 'Your data stays portable',
    text: 'Export income and expense records for any date range whenever you need them. No lock-in.',
    Mock: ExportMock,
  },
]

const steps = [
  { title: 'Create your account', text: 'Sign up free in under a minute.' },
  { title: 'Add income & expenses', text: 'Log transactions as they happen.' },
  {
    title: 'Review the picture',
    text: 'Use trends to spend and save with confidence.',
  },
]

const faqs = [
  {
    q: 'Is Budgee free?',
    a: 'Creating an account is free. Sign up, add your first transaction, and see your dashboard in under a minute.',
  },
  {
    q: 'What can I track?',
    a: 'Income and expenses with categories and emoji, a live balance overview, 30-day income and expense trends, and a daily breakdown.',
  },
  {
    q: 'How is my data protected?',
    a: 'Sessions use short-lived access tokens with an httpOnly refresh cookie, and the API is rate-limited and input-sanitised.',
  },
  {
    q: 'Can I export my data?',
    a: 'Yes. Download your income and expense records for any date range whenever you like.',
  },
  {
    q: 'Which currency does it use?',
    a: 'Amounts are tracked in Indian rupees (₹).',
  },
]

const Landing = () => {
  const root = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeId, setActiveId] = useState('')
  const [showStickyCta, setShowStickyCta] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const authMode =
    pathname === '/login' ? 'login' : pathname === '/signup' ? 'signup' : null

  const scrollTo = (e, href) => {
    e.preventDefault()
    setMenuOpen(false)
    gsap.to(window, {
      duration: 0.9,
      ease: 'power3.inOut',
      scrollTo: { y: href, offsetY: 72 },
    })
  }

  useGSAP(
    () => {
      // Scroll-spy + sticky CTA are behaviour, not decoration: always on.
      navLinks.forEach(({ href }) =>
        ScrollTrigger.create({
          trigger: href,
          start: 'top 45%',
          end: 'bottom 45%',
          onToggle: (self) =>
            setActiveId((cur) =>
              self.isActive ? href : cur === href ? '' : cur
            ),
        })
      )
      ScrollTrigger.create({
        trigger: '[data-hero]',
        start: 'bottom 20%',
        end: 'max',
        onToggle: (self) => setShowStickyCta(self.isActive),
      })

      const mm = gsap.matchMedia()
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const split = SplitText.create('[data-split]', {
          type: 'words',
          mask: 'words',
        })
        gsap
          .timeline({ defaults: { ease: 'power3.out' } })
          .from(split.words, {
            yPercent: 110,
            duration: 0.8,
            stagger: 0.07,
            ease: 'expo.out',
          })
          .from(
            '[data-hero-sub] > *',
            { y: 16, opacity: 0, duration: 0.6, stagger: 0.08 },
            '-=0.4'
          )
          .from(
            '[data-hero-mock]',
            { y: 32, opacity: 0, duration: 0.8 },
            '-=0.7'
          )
          .from(
            '[data-bar]',
            { scaleY: 0, duration: 0.6, stagger: 0.05 },
            '-=0.4'
          )

        const bal = { v: 0 }
        const balEl = root.current.querySelector('[data-count]')
        gsap.to(bal, {
          v: 84250,
          duration: 1.6,
          delay: 0.5,
          ease: 'power2.out',
          onUpdate: () => {
            balEl.textContent = Math.round(bal.v).toLocaleString('en-IN')
          },
        })

        gsap.utils.toArray('[data-reveal]').forEach((group) => {
          gsap.from(group.querySelectorAll('[data-item]'), {
            y: 24,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: { trigger: group, start: 'top 85%', once: true },
          })
        })

        gsap.from('[data-fill]', {
          scaleX: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '[data-fill]',
            start: 'top 90%',
            once: true,
          },
        })
      })

      return () => mm.revert()
    },
    { scope: root }
  )

  return (
    <div
      ref={root}
      className="min-h-dvh overflow-x-hidden bg-[var(--page-bg)] text-[var(--text-primary)]"
    >
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--page-bg)_88%,transparent)] backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={Logo} alt="" className="h-7 w-7 object-contain" />
            <span className="font-semibold tracking-tight">Budgee</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => scrollTo(e, l.href)}
                aria-current={activeId === l.href ? 'true' : undefined}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors hover:text-[var(--text-primary)]',
                  activeId === l.href
                    ? 'bg-[var(--surface-muted)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                )}
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeControls compact />
            <Link
              to="/login"
              className={cn(btn('ghost', 'sm'), 'hidden sm:inline-flex')}
            >
              Sign in
            </Link>
            <Link to="/signup" className={btn('default', 'sm')}>
              Sign up
            </Link>
            <button
              type="button"
              className="rounded-lg p-2 text-xl md:hidden"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <HiOutlineX /> : <HiOutlineMenu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav className="flex flex-col border-t border-[var(--border)] px-4 py-2 md:hidden">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => scrollTo(e, l.href)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium"
            >
              Sign in
            </Link>
          </nav>
        )}
      </header>

      <main>
        <section data-hero>
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
            <div>
              <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
                <span data-split className="block">
                  Know where
                </span>
                <span data-split className="block">
                  your money goes.
                </span>
              </h1>
              <div data-hero-sub>
                <p className="mt-5 max-w-lg text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
                  Budgee tracks your income and expenses in one calm dashboard,
                  so you can spot patterns and spend with confidence.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/signup" className={btn('default', 'lg')}>
                    Get started free <LuArrowRight />
                  </Link>
                  <Link to="/login" className={btn('outline', 'lg')}>
                    Sign in
                  </Link>
                </div>
                <p className="mt-4 text-sm text-[var(--text-subtle)]">
                  Free to sign up · Export your data anytime
                </p>
              </div>
            </div>
            <div className="flex lg:justify-end">
              <HeroMock />
            </div>
          </div>
        </section>

        <section
          id="features"
          data-reveal
          className="scroll-mt-20 border-t border-[var(--border)]"
        >
          <div className="mx-auto max-w-6xl space-y-20 px-4 py-20 sm:px-6">
            <div data-item className="max-w-xl">
              <p className="text-sm font-medium text-[var(--accent)]">
                Features
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything you need to stay in control.
              </h2>
            </div>
            {features.map(({ title, text, Mock }, i) => (
              <div
                key={title}
                data-item
                className="grid items-center gap-10 md:grid-cols-2"
              >
                <div className={i % 2 ? 'md:order-2' : undefined}>
                  <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    {title}
                  </h3>
                  <p className="mt-3 max-w-md leading-7 text-[var(--text-secondary)]">
                    {text}
                  </p>
                </div>
                <div className="max-w-md md:justify-self-center">
                  <Mock />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="how"
          data-reveal
          className="scroll-mt-20 border-t border-[var(--border)] bg-[var(--surface-muted)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2
              data-item
              className="text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Up and running in three steps
            </h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  data-item
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <span className="text-sm font-semibold text-[var(--accent)] tabular-nums">
                    0{i + 1}
                  </span>
                  <h3 className="mt-3 font-semibold tracking-tight">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    {s.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="faq"
          data-reveal
          className="mx-auto max-w-3xl scroll-mt-20 px-4 py-20 sm:px-6"
        >
          <h2
            data-item
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Questions, answered.
          </h2>
          <FaqList faqs={faqs} />
        </section>

        <section data-reveal className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div
            data-item
            className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:flex-row sm:items-center sm:p-10"
          >
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Start tracking today.
              </h2>
              <p className="mt-2 text-[var(--text-secondary)]">
                Create a free account and add your first transaction in a
                minute.
              </p>
            </div>
            <Link to="/signup" className={cn(btn('default', 'lg'), 'shrink-0')}>
              Create your account <LuArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--border)] pb-24 pt-8 md:pb-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-[var(--text-subtle)] sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <img src={Logo} alt="" className="h-5 w-5 object-contain" />
            <span className="font-medium text-[var(--text-secondary)]">
              Budgee
            </span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <InstallButton />
          <a
            href="https://github.com/shrivastavpush/budgee"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 transition-colors hover:text-[var(--text-primary)]"
          >
            <FaGithub className="text-lg" />
            Like this project? Star on GitHub
          </a>
        </div>
      </footer>

      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] p-3 transition-transform duration-300 md:hidden',
          showStickyCta && !authMode ? 'translate-y-0' : 'translate-y-full'
        )}
      >
        <Link to="/signup" className={cn(btn('default', 'lg'), 'w-full')}>
          Get started free <LuArrowRight />
        </Link>
      </div>

      {authMode && (
        <AuthModal
          mode={authMode}
          onModeChange={(m) => navigate(`/${m}`, { replace: true })}
          onClose={() => navigate('/', { replace: true })}
        />
      )}
      <Outlet />
    </div>
  )
}

export default Landing
