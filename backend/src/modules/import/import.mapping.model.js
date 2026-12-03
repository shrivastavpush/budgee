const mongoose = require('mongoose')

// "When an import produces <fromKey>, file it under <to>": learned from the category
// edits a user makes in the import preview, so the next file needs fewer fixes.
const ImportMappingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: { type: String, enum: ['income', 'expense'], required: true },
    fromKey: { type: String, required: true, maxlength: 100 }, // lowercased
    to: { type: String, required: true, maxlength: 100 },
  },
  { timestamps: true }
)

ImportMappingSchema.index({ userId: 1, type: 1, fromKey: 1 }, { unique: true })

module.exports = mongoose.model('ImportMapping', ImportMappingSchema)
