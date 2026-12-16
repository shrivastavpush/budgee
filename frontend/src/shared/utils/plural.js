// "1 transaction", "3 transactions"; pass `many` for irregular plurals ("entries").
export const pluralize = (n, one, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`
