const mongoose = require('mongoose')
const { amountField } = require('../../utils/money')
const { FREQUENCIES } = require('../../utils/recurrence')

// A rule that turns into a real Income/Expense row on each due date.
// `nextRunAt` is the next occurrence still to be created (UTC midnight).
const RecurringSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: { type: String, enum: ['income', 'expense'], required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 }, // source / category
    icon: { type: String, default: '' },
    note: { type: String, maxlength: 200 },
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    amountCents: amountField,
    frequency: { type: String, enum: FREQUENCIES, required: true },
    anchorDay: { type: Number, min: 1, max: 31, required: true },
    nextRunAt: { type: Date, required: true },
    endDate: { type: Date, default: null },
    active: { type: Boolean, default: true },
    lastRunAt: { type: Date, default: null },
  },
  { timestamps: true }
)

// The catch-up query: this user's active rules that are due.
RecurringSchema.index({ userId: 1, active: 1, nextRunAt: 1 })

module.exports = mongoose.model('Recurring', RecurringSchema)
