// Prints a VAPID key pair for push reminders. Run once, put the values in the backend
// environment (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY) and keep the private key secret.
//   node scripts/generate-vapid-keys.js
const webpush = require('web-push')

const { publicKey, privateKey } = webpush.generateVAPIDKeys()
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log(
  'VAPID_SUBJECT=mailto:you@example.com   # or your site URL, https://...'
)
console.log(
  'PUSH_CRON_SECRET=<a long random string, also set in GitHub secrets>'
)
