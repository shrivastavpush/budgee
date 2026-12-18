const mongoose = require('mongoose')

// One row per user per day: where net worth stood. Written whenever accounts are
// read or changed, so the trend starts the day accounts are first used and a day
// with no visit has no point (the chart just joins its neighbours).
const SnapshotSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: { type: String, required: true }, // YYYY-MM-DD in the app's zone
    assetsCents: { type: Number, required: true },
    liabilitiesCents: { type: Number, required: true },
    netCents: { type: Number, required: true }, // may be negative
  },
  { timestamps: true }
)

SnapshotSchema.index({ userId: 1, date: 1 }, { unique: true })

module.exports = mongoose.model('AccountSnapshot', SnapshotSchema)
