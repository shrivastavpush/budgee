import { API_PATHS } from '../../../shared/utils/apiPaths'
import { useTransactions } from '../../../shared/hooks/useTransactions'

const paths = {
  list: API_PATHS.EXPENSE.GET_ALL_EXPENSE,
  add: API_PATHS.EXPENSE.ADD_EXPENSE,
  update: API_PATHS.EXPENSE.UPDATE_EXPENSE,
  remove: API_PATHS.EXPENSE.DELETE_EXPENSE,
  overview: API_PATHS.EXPENSE.EXPENSE_OVERVIEW,
  download: API_PATHS.EXPENSE.DOWNLOAD_EXPENSE_EXCEL,
}

export const useExpense = () => {
  const t = useTransactions({
    kind: 'expense',
    nameField: 'category',
    nameLabel: 'Category',
    paths,
    overviewDays: 30,
  })

  return {
    expenseData: t.items,
    loading: t.loading,
    error: t.error,
    pagination: t.pagination,
    overview: t.overview,
    fetchExpenseOverview: t.fetchOverview,
    days: t.days,
    changeDays: t.changeDays,
    fetchExpenseDetails: t.fetchDetails,
    addExpense: t.add,
    editExpense: t.edit,
    deleteExpense: t.remove,
    downloadExpenseReport: t.downloadReport,
    filters: t.filters,
    summary: t.summary,
    applyFilters: t.applyFilters,
    clearFilters: t.clearFilters,
  }
}
