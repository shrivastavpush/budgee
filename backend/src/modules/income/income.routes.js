const handlers = require('./income.controller')
const transactionRoutes = require('../transactions/transaction.routes.factory')

module.exports = transactionRoutes({
  field: 'source',
  label: 'Source',
  handlers,
})
