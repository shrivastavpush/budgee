const mongoose = require('mongoose')
const { amountField } = require('../../utils/money')

// One monthly spending limit per category per user. `categoryKey` is the
// lowercased category so "Food" and "food" are the same budget and match the
// same expenses.
const BudgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: { type: String, required: true, trim: true, maxlength: 100 },
    categoryKey: { type: String, required: true },
    limitCents: amountField, // integer paise; the API exposes decimal `limit`
  },
  { timestamps: true }
)

BudgetSchema.index({ userId: 1, categoryKey: 1 }, { unique: true })

module.exports = mongoose.model('Budget', BudgetSchema)
