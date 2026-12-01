const Income = require('./income.model')
const factory = require('../transactions/transaction.controller.factory')

module.exports = factory({
  Model: Income,
  field: 'source',
  label: 'Source',
  entity: 'Income',
  type: 'income',
})
