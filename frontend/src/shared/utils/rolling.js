// Where an odometer number starts from. A figure only rolls when it actually
// changes: coming back to a screen (tab switch) shows the last value as it is.
//
//   shown last time  -> start there (rolls only if the value moved since)
//   first time ever  -> start from zeros, so the first load counts up once
//   no id to track   -> start at the value (rolls only on later changes)
const lastShown = new Map()

const zeros = (text) => text.replace(/\d/g, '0')

export const rollStart = (id, text) => {
  if (!id) return text
  return lastShown.has(id) ? lastShown.get(id) : zeros(text)
}

export const rollSettled = (id, text) => {
  if (id) lastShown.set(id, text)
}

export const resetRolling = () => lastShown.clear()
