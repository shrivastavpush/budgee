const mongoose = require('mongoose')

// Palette tokens the client maps to real colours (null = derived from the name).
const COLORS = [
  'green',
  'blue',
  'violet',
  'rose',
  'orange',
  'amber',
  'cyan',
  'slate',
]

// A named bucket for income sources or expense categories. Transactions keep the
// plain name (free text still works); this collection holds the look (colour,
// icon) and is the list the app offers. `nameKey` is the lowercased name so
// "Food" and "food" are the same category.
const CategorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: { type: String, enum: ['income', 'expense'], required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameKey: { type: String, required: true },
    color: { type: String, enum: [...COLORS, null], default: null },
    icon: { type: String, maxlength: 16, default: null },
  },
  { timestamps: true }
)

CategorySchema.index({ userId: 1, type: 1, nameKey: 1 }, { unique: true })

const Category = mongoose.model('Category', CategorySchema)
Category.COLORS = COLORS
module.exports = Category
