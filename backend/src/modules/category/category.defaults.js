// Starter categories for a user who has none yet, per type. Name, colour, emoji.
// Emojis match what the frontend derives from each name (shared/utils/emoji.js), so
// a renamed or recreated category keeps the same look.
module.exports = {
  expense: [
    ['Food', 'orange', '🍽️'],
    ['Groceries', 'green', '🛒'],
    ['Rent', 'violet', '🏠'],
    ['Travel', 'cyan', '🧳'],
    ['Bills', 'amber', '🧾'],
    ['Shopping', 'rose', '🛍️'],
    ['Health', 'blue', '🩺'],
    ['Entertainment', 'slate', '🎬'],
    ['Education', 'violet', '🎓'],
    ['Insurance', 'blue', '🛡️'],
    ['Subscriptions', 'cyan', '📺'],
  ],
  income: [
    ['Salary', 'green', '💼'],
    ['Freelance', 'blue', '💻'],
    ['Investments', 'violet', '📈'],
    ['Bonus', 'amber', '🎉'],
    ['Interest', 'cyan', '🏦'],
    ['Rental income', 'orange', '🏘️'],
    ['Refunds', 'slate', '↩️'],
    ['Gift', 'rose', '🎁'],
  ],
}
