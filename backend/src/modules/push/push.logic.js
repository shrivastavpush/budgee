// Pure rules for push reminders (no database, no network), so they can be tested.

// The server POSTs to whatever endpoint a client registers, so only the real browser
// push services are accepted: https, default port, no credentials, known host.
// (Anything else would let a client make the server call internal addresses.)
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Edge, Brave, Android
  /^updates\.push\.services\.mozilla\.com$/, // Firefox
  /^[a-z0-9-]+\.push\.apple\.com$/, // Safari / iOS web push
  /^[a-z0-9-]+\.notify\.windows\.com$/, // legacy Edge / Windows
]
const isPushEndpoint = (value) => {
  if (typeof value !== 'string' || value.length > 600) return false
  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }
  return (
    url.protocol === 'https:' &&
    !url.port &&
    !url.username &&
    !url.password &&
    PUSH_HOSTS.some((re) => re.test(url.hostname))
  )
}

// The user's calendar day, hour and weekday (0 = Sunday) in their time zone.
const localParts = (timeZone, now = new Date()) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
      weekday: 'short',
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value])
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(
      parts.weekday
    ),
  }
}

const WEEKLY_HOUR = 19 // Sunday evening, local time
// A tick may be late (GitHub cron delays, a cold server): a reminder still goes out
// within this many hours after its time, once.
const CATCH_UP_HOURS = 3
const within = (hour, from) => hour >= from && hour < from + CATCH_UP_HOURS

// Which reminders are due for one subscription right now? `sub` has { tz, hour,
// weekly, lastDaily, lastWeekly }. Each kind goes out at most once per local day.
const dueKinds = (sub, now = new Date()) => {
  const local = localParts(sub.tz, now)
  const due = []
  if (
    Number.isInteger(sub.hour) &&
    within(local.hour, sub.hour) &&
    sub.lastDaily !== local.date
  )
    due.push('daily')
  if (
    sub.weekly &&
    local.weekday === 0 &&
    within(local.hour, WEEKLY_HOUR) &&
    sub.lastWeekly !== local.date
  )
    due.push('weekly')
  return { due, date: local.date }
}

// "Already handled today" markers for when settings change: if the chosen time has
// already passed today, today's reminder is treated as sent (the first one is
// tomorrow's), so saving a setting never fires a reminder straight away.
const dailyMarker = (tz, hour, now = new Date()) => {
  if (!Number.isInteger(hour)) return null
  const local = localParts(tz, now)
  return local.hour >= hour ? local.date : null
}
const weeklyMarker = (tz, now = new Date()) => {
  const local = localParts(tz, now)
  return local.weekday === 0 && local.hour >= WEEKLY_HOUR ? local.date : null
}

const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`

// Text of the weekly recap push, or null when there is nothing to say.
const weeklyMessage = (spent, before) => {
  if (!(spent > 0)) return null
  const change =
    before > 0
      ? `, ${Math.abs(Math.round(((spent - before) / before) * 100))}% ${spent >= before ? 'more' : 'less'} than the week before`
      : ''
  return {
    title: 'Your week in Budgee',
    body: `You spent ${rupees(spent)} in the last 7 days${change}.`,
  }
}

// Heads-up for the expense that just pushed a category budget to 80% or past its
// limit. Only the crossing itself alerts, so later expenses in the same state stay quiet.
// `after` is the month's spend including this expense; all amounts in paise.
const budgetMessage = (category, limitCents, afterCents, amountCents) => {
  const before = afterCents - amountCents
  const used = Math.round((afterCents / limitCents) * 100)
  if (before < limitCents && afterCents >= limitCents) {
    return {
      title: `${category} budget is over`,
      body: `You've used ${used}% of this month's ${category} budget.`,
    }
  }
  if (before < limitCents * 0.8 && afterCents >= limitCents * 0.8) {
    return {
      title: `${category} budget: 80% used`,
      body: `You've used ${used}% of this month's ${category} budget.`,
    }
  }
  return null
}

const DAILY_MESSAGE = {
  title: 'Log today’s spending',
  body: 'It takes a few seconds. Add what you spent today.',
}

module.exports = {
  isPushEndpoint,
  localParts,
  dueKinds,
  dailyMarker,
  weeklyMarker,
  weeklyMessage,
  budgetMessage,
  DAILY_MESSAGE,
  WEEKLY_HOUR,
}
