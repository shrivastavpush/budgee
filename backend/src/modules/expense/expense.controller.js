const Expense = require('./expense.model')
const factory = require('../transactions/transaction.controller.factory')
const { notifyBudget } = require('../push/push.service')

module.exports = factory({
  Model: Expense,
  field: 'category',
  label: 'Category',
  entity: 'Expense',
  type: 'expense',
  onAdded: notifyBudget,
})
