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
  },
}
