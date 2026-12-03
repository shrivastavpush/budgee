const DAY_MS = 864e5

const keyOf = (name) =>
  String(name ?? '')
    .trim()
    .toLowerCase()
const dayOf = (date) => new Date(date).toISOString().slice(0, 10)

// Match each imported row at most once, just as the database-order scan did before.
const markDuplicates = (rows, existing, field) => {
  const exact = new Map()
  const byAmountAndDay = new Map()

  existing.forEach((item, index) => {
    const time = item.date.getTime()
    const entry = {
      index,
      cents: item.amountCents,
      time,
      used: false,
    }
    const key = `${keyOf(item[field])}|${item.amountCents}|${dayOf(item.date)}`
    let exactGroup = exact.get(key)
    if (!exactGroup) {
      exactGroup = { entries: [], cursor: 0 }
      exact.set(key, exactGroup)
    }
    exactGroup.entries.push(entry)

    let amountDays = byAmountAndDay.get(item.amountCents)
    if (!amountDays) {
      amountDays = new Map()
      byAmountAndDay.set(item.amountCents, amountDays)
    }
    const day = Math.floor(time / DAY_MS)
    let dayGroup = amountDays.get(day)
    if (!dayGroup) {
      dayGroup = { entries: [], cursor: 0 }
      amountDays.set(day, dayGroup)
    }
    dayGroup.entries.push(entry)
  })

  for (const row of rows) {
    const key = `${keyOf(row.name)}|${row.amountCents}|${dayOf(row.date)}`
    const group = exact.get(key)
    if (!group) continue

    while (group.entries[group.cursor]?.used) group.cursor++
    const match = group.entries[group.cursor]
    if (match) {
      match.used = true
      group.cursor++
      row.duplicate = true
    }
  }

  for (const row of rows) {
    if (row.duplicate) continue

    const time = row.date.getTime()
    const day = Math.floor(time / DAY_MS)
    const amountDays = byAmountAndDay.get(row.amountCents)
    if (!amountDays) continue

    let match = null
    for (const candidateDay of [day - 1, day, day + 1]) {
      const group = amountDays.get(candidateDay)
      if (!group) continue

      let candidate
      if (candidateDay === day) {
        while (group.entries[group.cursor]?.used) group.cursor++
        candidate = group.entries[group.cursor]
      } else {
        candidate = group.entries.find(
          (entry) => !entry.used && Math.abs(entry.time - time) <= DAY_MS
        )
      }

      if (candidate && (!match || candidate.index < match.index)) {
        match = candidate
      }
    }

    if (match) {
      match.used = true
      row.maybe = true
    }
  }
}

module.exports = { markDuplicates }
