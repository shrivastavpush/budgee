// Where a goal stands: 0..1 progress, what is left, and (with a deadline) how much to
// set aside each month to get there. Pure, so it is easy to test.
export const goalProgress = (goal, now = new Date()) => {
  const ratio = goal.target > 0 ? Math.min(goal.saved / goal.target, 1) : 0
  const left = Math.max(goal.target - goal.saved, 0)
  let perMonth = null
  let daysLeft = null
  if (goal.deadline && left > 0) {
    const [y, m, d] = goal.deadline.split('-').map(Number)
    const end = new Date(y, m - 1, d)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    daysLeft = Math.round((end - today) / 864e5)
    if (daysLeft > 0) perMonth = Math.ceil(left / Math.max(daysLeft / 30, 1))
  }
  return {
    ratio,
    left,
    done: left === 0 && goal.target > 0,
    perMonth,
    daysLeft,
  }
}
