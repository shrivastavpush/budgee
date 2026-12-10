const mongoose = require('mongoose')
const { amountField, jsonTransform } = require('../../utils/money')

const ExpenseSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    icon: { type: String },
    note: { type: String }, // optional short remark ("dinner with Asha")
    category: { type: String, required: true }, //Category
    amountCents: amountField, // integer cents; API exposes decimal `amount`
    date: { type: Date, default: Date.now },
    // Set by clients that queue writes offline, so a retried request is not added twice.
    clientId: { type: String },
    // Optional trip/group this belongs to (see modules/group). Absent = untagged.
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group' },
    // Rows added by one import share an id, so the whole import can be undone.
    importBatch: { type: String },
  },
  { timestamps: true, toJSON: { transform: jsonTransform } }
)

// Index for optimizing dashboard queries
// amountCents included so dashboard totals/windows are served from the index alone
ExpenseSchema.index({ userId: 1, date: -1, amountCents: 1 })

ExpenseSchema.index(
  { userId: 1, importBatch: 1 },
  { partialFilterExpression: { importBatch: { $type: 'string' } } }
)

ExpenseSchema.index(
  { userId: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } }
)

ExpenseSchema.index(
  { userId: 1, groupId: 1, date: -1 },
  { partialFilterExpression: { groupId: { $type: 'objectId' } } }
)

module.exports = mongoose.model('Expense', ExpenseSchema)
