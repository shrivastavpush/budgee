const mongoose = require('mongoose')
const Category = require('../category/category.model')

// A trip or a group is a named bucket that income and expenses can be tagged with
// (Goa trip, flat expenses, wedding). It is for one person's own bookkeeping: there is
// no splitting or sharing. Transactions hold the link (`groupId`); deleting a group
// only un-tags them.
const KINDS = ['trip', 'group']

const GroupSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    nameKey: { type: String, required: true }, // lowercase: "Goa" and "goa" are one trip
    kind: { type: String, enum: KINDS, default: 'trip' },
    icon: { type: String, maxlength: 16, default: null },
    color: { type: String, enum: [...Category.COLORS, null], default: null },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
  },
  { timestamps: true }
)

GroupSchema.index({ userId: 1, nameKey: 1 }, { unique: true })

const Group = mongoose.model('Group', GroupSchema)
Group.KINDS = KINDS
module.exports = Group
