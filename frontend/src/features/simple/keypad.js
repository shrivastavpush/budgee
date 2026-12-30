// The amount being typed on the Today keypad, as text. Keys are the digits, '.' and
// 'back'. Two decimals at most, no stray leading zeros, and a length cap so the figure
// always fits on screen.
const MAX_LENGTH = 9
const MAX_DECIMALS = 2

export const pressKey = (current, key) => {
  if (key === 'back') return current.slice(0, -1)
  if (key === '.') {
    if (current.includes('.')) return current
    return (current || '0') + '.'
  }
  if (!/^\d$/.test(key)) return current
  if (current.length >= MAX_LENGTH) return current
  const dot = current.indexOf('.')
  if (dot !== -1 && current.length - dot - 1 >= MAX_DECIMALS) return current
  if (current === '0') return key // "0" then "5" is "5", not "05"
  return current + key
}
