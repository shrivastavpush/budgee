import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  IconArrowRight,
  IconGithub,
  IconGoal,
  IconLock,
  IconMenu,
  IconRepeat,
  IconSmartphone,
  IconX,
} from '@/shared/utils/icons.jsx'
import { Badge } from '@/shared/ui/primitives/badge'
import { Card } from '@/shared/ui/primitives/card'
import { cn } from '../components/cn'
import { btn } from '../components/buttons'
import { FaqList } from '../components/Ui'
import { prefersReducedMotion } from '@/shared/motion'
import { useLandingMotion } from '../useLandingMotion'
import Logo from '@/shared/assets/Budgee.webp'
import InstallButton from '@/shared/pwa/InstallButton'
import ThemeControls from '@/features/theme/components/ThemeControls.jsx'
import AuthModal from '@/features/auth/components/AuthModal.jsx'
import {
  BudgetsMock,
  ExportMock,
  HeroMock,
  TransactionsMock,
} from '../components/Mocks'

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#how', label: 'How it works' },
  { href: '#faq', label: 'FAQ' },
]
const SECTION_IDS = navLinks.map((l) => l.href)

const features = [
  {
    title: 'Every transaction, one clear list',
    text: 'Log income and expenses with category, date and group details. Search, filter by category or date, and swipe to edit or delete with Undo.',
    Mock: TransactionsMock,
  },
  {
    title: 'See where your money actually goes',
    text: 'See all-time expenses, income and net balance at a glance, then review month-by-month summaries and category budgets. Rename, recolour or merge categories anytime.',
    Mock: BudgetsMock,
  },
  {
    title: 'Your data stays portable',
    text: 'Export income and expenses to Excel for any date range, or everything at once from Settings. No lock-in.',
    Mock: ExportMock,
  },
]

const highlights = [
  {
    Icon: IconGoal,
    title: 'Monthly budgets',
    text: 'Set a limit per category and watch it fill up, with a nudge before you overspend.',
  },
  {
    Icon: IconRepeat,
    title: 'Recurring items',
    text: 'Salary, rent and subscriptions are added for you on schedule.',
  },
  {
    Icon: IconSmartphone,
    title: 'Install and go offline',
    text: 'Add Budgee to your home screen on any device. Entries made offline sync when you are back online.',
  },
  {
    Icon: IconLock,
    title: 'App lock and privacy',
    text: 'Lock the app with a PIN or biometrics, hide amounts with one tap, and pick your own theme and accent colour.',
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
    a: 'Income and expenses with your own categories, searchable transactions, month-by-month summaries, monthly budgets and recurring items. Dashboard totals show all-time recorded activity.',
  },
  {
    q: 'How is my data protected?',
    a: 'Sessions use short-lived access tokens with an httpOnly refresh cookie, the API is rate-limited and input-sanitised, and you can add an app lock and change your password anytime.',
  },
  {
    q: 'Can I export my data?',
    a: 'Yes. Download your income and expense records as Excel for any date range, or everything from Settings.',
  },
  {
    q: 'Can I sign in with Google, and delete my account?',
    a: 'Yes to both. Continue with Google or use an email and password. In Settings you can pause your account or delete it permanently with all its data.',
  },
  {
    q: 'Can I use it offline or install it?',
    a: 'Yes. Install Budgee from your browser on Android, iOS or desktop. Transactions added offline are saved on your device and sync when you reconnect.',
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
  const [footerInView, setFooterInView] = useState(false)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const authMode =
    pathname === '/login' ? 'login' : pathname === '/signup' ? 'signup' : null

  const scrollTo = (e, href) => {
    e.preventDefault()
    setMenuOpen(false)
    // scroll-mt on each section leaves room for the sticky header.
    document.querySelector(href)?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  useLandingMotion(root, SECTION_IDS, {
    onActive: setActiveId,
    onSticky: setShowStickyCta,
    onFooter: setFooterInView,
  })

  return (
    <div
      ref={root}
      className="min-h-dvh overflow-x-hidden bg-[var(--page-bg)] text-[var(--text-primary)]"
    >
      <header className="sticky top-0 z-40 bg-[color-mix(in_srgb,var(--page-bg)_80%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <img src={Logo} alt="" className="h-7 w-7 object-contain" />
            <span className="font-display text-lg font-bold tracking-tight">
              Budgee
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Page">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => scrollTo(e, l.href)}
                aria-current={activeId === l.href ? 'true' : undefined}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-medium outline-none transition-colors hover:text-[var(--text-primary)] focus-visible:ring-[3px] focus-visible:ring-ring/40',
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
              className="rounded-full p-2 text-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 md:hidden"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              onClick={() => setMenuOpen((o) => !o)}
            >
              {menuOpen ? <IconX /> : <IconMenu />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav
            id="landing-menu"
            aria-label="Page"
            className="flex flex-col border-t border-[var(--border)] px-4 py-2 md:hidden"
          >
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={(e) => scrollTo(e, l.href)}
                className="rounded-full px-3 py-2.5 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="rounded-full px-3 py-2.5 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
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
              <Badge variant="accent" className="mb-5 px-3 py-1 text-sm">
                Free · Installable · Works offline
              </Badge>
              <h1 className="font-display text-5xl leading-[0.95] font-bold tracking-[-0.045em] sm:text-7xl lg:text-7xl xl:text-8xl">
                <span className="block">Know where</span>
                <span className="block text-primary">your money goes.</span>
              </h1>
              <div data-hero-sub>
                <p className="mt-5 max-w-lg text-base leading-7 text-[var(--text-secondary)] sm:text-lg">
                  Budgee tracks your income and expenses in one calm dashboard,
                  so you can spot patterns and spend with confidence.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link to="/signup" className={btn('default', 'lg')}>
                    Get started free <IconArrowRight />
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
            <div className="relative flex lg:justify-end">
              <img
                src={Logo}
                alt=""
                className="absolute -top-14 -right-2 z-10 size-28 rotate-6 object-contain drop-shadow-xl sm:size-32"
              />
              <HeroMock />
            </div>
          </div>
        </section>

        <section id="features" data-reveal className="scroll-mt-20">
          <div className="mx-auto max-w-6xl space-y-20 px-4 py-10 sm:px-6">
            <div data-item className="max-w-xl">
              <p className="text-sm font-semibold tracking-wide text-[var(--accent)] uppercase">
                Features
              </p>
              <h2 className="type-headline mt-2 sm:text-5xl">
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
                  <h3 className="type-title-lg sm:text-3xl">{title}</h3>
                  <p className="mt-3 max-w-md leading-7 text-[var(--text-secondary)]">
                    {text}
                  </p>
                </div>
                <div className="max-w-md md:justify-self-center">
                  <Mock />
                </div>
              </div>
            ))}
            <div data-item className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map(({ Icon, title, text }) => (
                <Card key={title} className="p-5">
                  <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-xl text-primary">
                    <Icon aria-hidden="true" />
                  </span>
                  <h3 className="type-title mt-4">{title}</h3>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    {text}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section
          id="how"
          data-reveal
          className="scroll-mt-20 bg-[var(--surface-container)]"
        >
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <h2 data-item className="type-headline sm:text-5xl">
              Up and running in three steps
            </h2>
            <ol className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  data-item
                  className="rounded-card bg-[var(--surface)] p-6 shadow-card"
                >
                  <span className="flex size-10 items-center justify-center rounded-full bg-foreground font-display text-base font-bold text-background tabular-nums">
                    {i + 1}
                  </span>
                  <h3 className="type-title mt-4">{s.title}</h3>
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
          className="mx-auto max-w-3xl scroll-mt-20 px-4 py-10 sm:px-6"
        >
          <h2 data-item className="type-headline sm:text-5xl">
            Questions, answered.
          </h2>
          <FaqList faqs={faqs} />
        </section>

        <section data-reveal className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div
            data-item
            className="flex flex-col items-start justify-between gap-6 rounded-sheet border border-[var(--accent-border)] bg-accent-soft p-8 sm:flex-row sm:items-center sm:p-10"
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
              Create your account <IconArrowRight />
            </Link>
          </div>
        </section>
      </main>

      <footer className="m-0 bg-[var(--surface-muted)] p-0">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 text-sm text-[var(--text-subtle)] sm:px-6">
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
            <IconGithub className="text-lg" />
            Like this project? Star on GitHub
          </a>
        </div>
      </footer>

      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-30 rounded-t-sheet border-t border-border/60 bg-[var(--surface)] p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-float transition-transform duration-300 md:hidden',
          showStickyCta && !footerInView && !authMode
            ? 'translate-y-0'
            : 'translate-y-full'
        )}
      >
        <Link to="/signup" className={cn(btn('default', 'lg'), 'w-full')}>
          Get started free <IconArrowRight />
        </Link>
      </div>

      {authMode && (
        <AuthModal
          mode={authMode}
          onModeChange={(m) => navigate(`/${m}`, { replace: true })}
          onClose={() => navigate('/', { replace: true })}
        />
      )}
    </div>
  )
}

export default Landing
