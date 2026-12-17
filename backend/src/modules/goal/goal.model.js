const mongoose = require('mongoose')
const { amountField } = require('../../utils/money')

// A savings goal: a target and how much has been set aside so far. Contributions are
// tracked on the goal only; they are not income or expense, so balances and budgets
// are untouched.
const GoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    targetCents: amountField, // integer paise; the API exposes decimal `target`
    savedCents: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Enter a valid amount',
      },
    },
    deadline: { type: Date, default: null }, // UTC midnight of the chosen day
  },
  { timestamps: true }
)

module.exports = mongoose.model('Goal', GoalSchema)
