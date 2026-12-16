import { API_PATHS } from '@/shared/api'

// What differs between the two kinds of transaction, in one place: the name field,
// its label, and the endpoints. Every list, form and page reads from here.
export const KINDS = {
  expense: {
    nameField: 'category',
    nameLabel: 'Category',
    paths: {
      add: API_PATHS.EXPENSE.ADD_EXPENSE,
      update: API_PATHS.EXPENSE.UPDATE_EXPENSE,
      remove: API_PATHS.EXPENSE.DELETE_EXPENSE,
      download: API_PATHS.EXPENSE.DOWNLOAD_EXPENSE_EXCEL,
    },
  },
  income: {
    nameField: 'source',
    nameLabel: 'Source',
    paths: {
      add: API_PATHS.INCOME.ADD_INCOME,
      update: API_PATHS.INCOME.UPDATE_INCOME,
      remove: API_PATHS.INCOME.DELETE_INCOME,
      download: API_PATHS.INCOME.DOWNLOAD_INCOME_EXCEL,
    },
  },
}

// 'income' | 'expense' for any API row (the combined list tags rows with `type`).
export const kindOfRow = (row) =>
  row.type ?? ('category' in row ? 'expense' : 'income')
