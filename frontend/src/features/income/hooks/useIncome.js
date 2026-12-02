import { API_PATHS } from '../../../shared/utils/apiPaths'
import { useTransactions } from '../../../shared/hooks/useTransactions'

const paths = {
  list: API_PATHS.INCOME.GET_ALL_INCOME,
  add: API_PATHS.INCOME.ADD_INCOME,
  update: API_PATHS.INCOME.UPDATE_INCOME,
  remove: API_PATHS.INCOME.DELETE_INCOME,
  overview: API_PATHS.INCOME.INCOME_OVERVIEW,
  download: API_PATHS.INCOME.DOWNLOAD_INCOME_EXCEL,
}

export const useIncome = () => {
  const t = useTransactions({
    kind: 'income',
    nameField: 'source',
    nameLabel: 'Source',
    paths,
    overviewDays: 30,
  })

  return {
    incomeData: t.items,
    loading: t.loading,
    error: t.error,
    pagination: t.pagination,
    overview: t.overview,
    fetchIncomeOverview: t.fetchOverview,
    days: t.days,
    changeDays: t.changeDays,
    fetchIncomeDetails: t.fetchDetails,
    addIncome: t.add,
    editIncome: t.edit,
    deleteIncome: t.remove,
    downloadIncomeReport: t.downloadReport,
    filters: t.filters,
    summary: t.summary,
    applyFilters: t.applyFilters,
    clearFilters: t.clearFilters,
  }
}
