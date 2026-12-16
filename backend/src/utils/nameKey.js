// The case-insensitive identity of a user-given name: "Goa" and " goa " are one trip,
// one category. Stored as `nameKey` next to the name.
const keyOf = (name) => name.trim().toLowerCase()

module.exports = { keyOf }
