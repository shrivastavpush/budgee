// Only what the client needs. A whitelist (not "everything except the password"), so a
// field added to the model later, such as tokenVersion, can never leak by accident.
const toPublicUser = (user) => {
  const u = user.toObject ? user.toObject() : user
  return {
    _id: u._id,
    fullName: u.fullName,
    email: u.email,
    profileImageUrl: u.profileImageUrl ?? null,
    // Lets the client offer Google as a way to confirm sensitive actions.
    googleLinked: Boolean(u.googleId),
    createdAt: u.createdAt,
  }
}

module.exports = { toPublicUser }
