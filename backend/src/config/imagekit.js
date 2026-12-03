const ImageKit = require('@imagekit/nodejs')
const { env } = require('./env')

let client

/** Lazily create the client so boot doesn't require ImageKit env vars. */
const getImageKit = () => {
  if (!client) {
    client = new ImageKit({
      privateKey: env.imagekitPrivateKey,
    })
  }
  return client
}

module.exports = {
  files: {
    upload: (...args) => getImageKit().files.upload(...args),
    delete: (...args) => getImageKit().files.delete(...args),
  },
  // Best effort: a failed cleanup must never fail the request that triggered it.
  deleteQuietly: async (fileId) => {
    if (!fileId) return
    try {
      await getImageKit().files.delete(fileId)
    } catch (error) {
      console.warn('ImageKit cleanup failed:', error.message)
    }
  },
}
