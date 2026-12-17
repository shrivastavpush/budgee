import { amountProblem } from '@/shared/utils/validation.js'

// Returns a message when the form values are invalid, otherwise null.
export const validate = (values, nameField, nameLabel) => {
  if (!String(values[nameField] ?? '').trim())
    return `Choose a ${nameLabel.toLowerCase()}`
  const amountIssue = amountProblem(values.amount)
  if (amountIssue) return amountIssue
  if (!values.date) return 'Choose a date'
  return null
}

export const payloadOf = (values, nameField) => ({
  [nameField]: values[nameField],
  amount: values.amount,
  date: values.date,
  ...(values.note !== undefined && { note: values.note }),
  ...(values.groupId !== undefined && { groupId: values.groupId }),
})
