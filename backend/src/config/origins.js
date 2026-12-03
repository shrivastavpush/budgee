const { env } = require('./env')

const allowedOrigins = [
  env.clientUrl,
  'https://budgeee.vercel.app',
  'https://budgee-rho.vercel.app',
  ...(env.isProd ? [] : ['http://localhost:5173']),
].filter(Boolean)

module.exports = { allowedOrigins }
