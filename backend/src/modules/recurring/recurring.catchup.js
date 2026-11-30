const Recurring = require('./recurring.model')
const Income = require('../income/income.model')
const Expense = require('../expense/expense.model')
const { createMaterializer } = require('./recurring.service')

const materializeDue = createMaterializer({ Recurring, Income, Expense })

// For read endpoints: never let a catch-up problem break the page being loaded.
const catchUp = async (userId) => {
  try {
    return await materializeDue(userId)
  } catch (error) {
    console.error('Recurring catch-up failed:', error)
    return 0
  }
}

module.exports = { materializeDue, catchUp }
