const handlers = require('./expense.controller')
const transactionRoutes = require('../transactions/transaction.routes.factory')

module.exports = transactionRoutes({
  field: 'category',
  label: 'Category',
  handlers,
})
