const mongoose = require('mongoose')

// One browser/device that agreed to get reminders, with what it wants. A user can
// have several (phone, laptop). `endpoint` is the push service's address for the device.
const PushSubscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    endpoint: { type: String, required: true, unique: true, maxlength: 600 },
    p256dh: { type: String, required: true, maxlength: 200 },
    auth: { type: String, required: true, maxlength: 100 },
    tz: { type: String, default: 'UTC' },
    hour: { type: Number, min: 0, max: 23, default: null }, // daily reminder; null = off
    weekly: { type: Boolean, default: false }, // Sunday 7pm recap
    alerts: { type: Boolean, default: false }, // budget at 80% / over
    lastDaily: { type: String, default: null }, // local YYYY-MM-DD of the last send
    lastWeekly: { type: String, default: null },
  },
  { timestamps: true }
)

module.exports = mongoose.model('PushSubscription', PushSubscriptionSchema)
