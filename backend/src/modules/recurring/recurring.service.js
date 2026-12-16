const { nextOccurrence } = require('../../utils/recurrence')

const MAX_PER_RULE = 400 // safety cap per call (weekly rule dormant for years)
const MAX_RULES = 200

// Creates the real transactions for every recurring rule that has come due.
// Called lazily (dashboard / lists / recurring page) so it works on hosts that
// sleep and needs no scheduler. Each occurrence is claimed with a
// compare-and-set on `nextRunAt`, so concurrent requests never double-create.
const createMaterializer = ({ Recurring, Income, Expense }) => {
  const modelFor = (type) =>
    type === 'income'
      ? { Model: Income, field: 'source' }
      : { Model: Expense, field: 'category' }

  return async function materializeDue(userId, now = new Date()) {
    const rules = await Recurring.find({
      userId,
      active: true,
      nextRunAt: { $lte: now },
    })
      .limit(MAX_RULES)
      .lean()

    let created = 0
    for (const rule of rules) {
      let current = rule.nextRunAt
      let lastRun = rule.lastRunAt ?? null
      for (let steps = 0; current <= now && steps < MAX_PER_RULE; steps++) {
        if (rule.endDate && current > rule.endDate) break
        const next = nextOccurrence(current, rule.frequency, rule.anchorDay)

        const claimed = await Recurring.findOneAndUpdate(
          { _id: rule._id, active: true, nextRunAt: current },
          { $set: { nextRunAt: next, lastRunAt: current } }
        )
        if (!claimed) break // another request already took this occurrence

        const { Model, field } = modelFor(rule.type)
        try {
          await Model.create({
            userId: rule.userId,
            icon: rule.icon || '',
            [field]: rule.name,
            amountCents: rule.amountCents,
            date: current,
            ...(rule.note !== undefined && { note: rule.note }),
            ...(rule.groupId && { groupId: rule.groupId }),
          })
        } catch (error) {
          // Give the occurrence back so it is retried next time.
          await Recurring.updateOne(
            { _id: rule._id, nextRunAt: next },
            { $set: { nextRunAt: current, lastRunAt: lastRun } }
          )
          throw error
        }
        created++
        lastRun = current
        current = next
      }

      // Past its end date: stop the rule so it no longer shows as upcoming.
      if (rule.endDate && current > rule.endDate) {
        await Recurring.updateOne(
          { _id: rule._id, active: true },
          { $set: { active: false } }
        )
      }
    }
    return created
  }
}

module.exports = { createMaterializer }
