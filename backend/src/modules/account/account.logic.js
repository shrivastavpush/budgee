const KINDS = ['cash', 'bank', 'wallet', 'investment', 'credit', 'loan']
const LIABILITY_KINDS = ['credit', 'loan']

// Assets, liabilities and net worth in integer paise.
const netWorth = (accounts) => {
  let assetsCents = 0
  let liabilitiesCents = 0
  for (const a of accounts) {
    if (LIABILITY_KINDS.includes(a.kind)) liabilitiesCents += a.balanceCents
    else assetsCents += a.balanceCents
  }
  return {
    assetsCents,
    liabilitiesCents,
    netCents: assetsCents - liabilitiesCents,
  }
}

module.exports = { KINDS, LIABILITY_KINDS, netWorth }
