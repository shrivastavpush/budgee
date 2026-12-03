const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

// Work factor for password hashes (2^12 rounds). Older accounts hashed at 10 still verify.
const BCRYPT_ROUNDS = 12

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 8 },
    // Google account id (`sub`) once the user signs in with Google.
    googleId: { type: String, unique: true, sparse: true },
    // Set while the account is paused; signing in again clears it.
    deactivatedAt: { type: Date, default: null },
    profileImageUrl: { type: String, default: null },
    // ImageKit id of an uploaded photo (null for Google pictures), used to clean up.
    profileImageFileId: { type: String, default: null, select: false },
    // Bumped on logout to revoke every outstanding refresh token.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
)

// Hashing password before saving
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return

  const salt = await bcrypt.genSalt(BCRYPT_ROUNDS) // Generate salt
  this.password = await bcrypt.hash(this.password, salt) // Hash password
})

// Comparing passwords
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model('User', UserSchema)
User.BCRYPT_ROUNDS = BCRYPT_ROUNDS
module.exports = User
