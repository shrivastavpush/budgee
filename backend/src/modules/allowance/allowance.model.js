const mongoose = require('mongoose')
const { amountField } = require('../../utils/money')

// One spending period per user: an amount to last from `startDate` to `endDate`
// (inclusive, YYYY-MM-DD in the user's calendar). Simple mode turns it into "how much
// can I spend today". It reads expenses; it never changes them.
const AllowanceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    amountCents: amountField,
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Allowance', AllowanceSchema)
