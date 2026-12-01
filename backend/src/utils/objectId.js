const mongoose = require('mongoose')

const HEX_24 = /^[0-9a-f]{24}$/i

// Only a plain 24-hex string becomes an ObjectId. Anything else (operator objects
// like { $ne: null }, 12-char strings that mongoose also accepts) returns null.
const toObjectId = (value) =>
  typeof value === 'string' && HEX_24.test(value)
    ? new mongoose.Types.ObjectId(value)
    : null

module.exports = { toObjectId }
