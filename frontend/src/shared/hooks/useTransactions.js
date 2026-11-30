import { useCallback, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import axiosInstance from '../utils/axiosInstance'
import { downloadFile } from '../utils/downloadUtils'
import { invalidateDashboard } from '../utils/dashboardCache'

const PAGE_SIZE = 20

// Shared data layer for income and expense (the two only differ in endpoints,
// the name field, and the overview window). See useIncome / useExpense.
export const useTransactions = ({
  kind, // 'income' | 'expense' (used for messages)
  nameField, // 'source' | 'category'
  nameLabel, // 'Source' | 'Category'
  paths, // { list, add, update(id), remove(id), overview, download }
  overviewDays,
}) => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState(null)
  const [overview, setOverview] = useState([])
  const [summary, setSummary] = useState(null) // totals for the current filters
  const [filters, setFilters] = useState({}) // { from, to, q, min, max, sort }
  const pageRef = useRef(1)
  const filtersRef = useRef({}) // same as `filters`, readable inside callbacks
  const listReqRef = useRef(0) // ignore out-of-order list responses
  const overviewReqRef = useRef(0)

  const fetchDetails = useCallback(
    async (requestedPage) => {
      const nextPage =
        Number.isInteger(requestedPage) && requestedPage > 0
          ? requestedPage
          : pageRef.current || 1
      const reqId = ++listReqRef.current
      setLoading(true)
      try {
        const get = (page) =>
          axiosInstance.get(paths.list, {
            params: { page, limit: PAGE_SIZE, ...filtersRef.current },
          })
        let response = await get(nextPage)
        let data = response.data?.data || []
        let currentPage = nextPage
        // Deleted the last row of the last page: step back one page.
        if (data.length === 0 && nextPage > 1) {
          const lastPage = response.data?.pagination?.pages || nextPage - 1
          currentPage = Math.max(1, Math.min(nextPage - 1, lastPage))
          response = await get(currentPage)
          data = response.data?.data || []
        }
        if (reqId !== listReqRef.current) return
        setItems(data)
        setPagination(response.data?.pagination ?? null)
        setSummary(response.data?.summary ?? null)
        pageRef.current = response.data?.pagination?.page || currentPage
      } catch (error) {
        if (reqId !== listReqRef.current) return
        console.error(`Failed to fetch ${kind}`, error)
        toast.error(`Failed to fetch ${kind} details`)
      } finally {
        if (reqId === listReqRef.current) setLoading(false)
      }
    },
    // paths/kind are constants per hook instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Daily totals across the whole window (not just the visible page).
  const fetchOverview = useCallback(
    async () => {
      const reqId = ++overviewReqRef.current
      try {
        const response = await axiosInstance.get(paths.overview, {
          // Bucket days in the user's own timezone, like the dashboard does.
          params: {
            days: overviewDays,
            tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        })
        if (reqId === overviewReqRef.current) setOverview(response.data || [])
      } catch (error) {
        if (reqId !== overviewReqRef.current) return
        console.error(`Failed to fetch ${kind} overview`, error)
        toast.error(`Failed to load ${kind} overview`)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // Returns a message when invalid, otherwise null.
  const validate = (values) => {
    if (!String(values[nameField] ?? '').trim())
      return `${nameLabel} is required`
    const amount = Number(values.amount)
    if (!amount || Number.isNaN(amount) || amount <= 0) {
      return 'Amount should be a valid number greater than 0'
    }
    if (!values.date) return 'Date is required'
    return null
  }

  const payloadOf = (values) => ({
    [nameField]: values[nameField],
    amount: values.amount,
    date: values.date,
    icon: values.icon,
  })

  const add = async (values) => {
    const problem = validate(values)
    if (problem) {
      toast.error(problem)
      return false
    }
    try {
      await axiosInstance.post(paths.add, payloadOf(values))
      invalidateDashboard()
      toast.success(
        `${kind[0].toUpperCase()}${kind.slice(1)} added successfully`
      )
      return true
    } catch (error) {
      console.error(`Error while adding ${kind}`, error)
      toast.error(error.response?.data?.message || `Error adding ${kind}`)
      return false
    }
  }

  const edit = async (id, values) => {
    const problem = validate(values)
    if (problem) {
      toast.error(problem)
      return false
    }
    try {
      await axiosInstance.patch(paths.update(id), payloadOf(values))
      invalidateDashboard()
      toast.success(
        `${kind[0].toUpperCase()}${kind.slice(1)} updated successfully`
      )
      fetchDetails()
      return true
    } catch (error) {
      console.error(`Error while updating ${kind}`, error)
      toast.error(error.response?.data?.message || `Error updating ${kind}`)
      return false
    }
  }

  const remove = async (id) => {
    // Optimistic: drop the row immediately, restore it if the request fails.
    const snapshot = items
    setItems((prev) => prev.filter((t) => t._id !== id))
    try {
      await axiosInstance.delete(paths.remove(id))
      invalidateDashboard()
      toast.success(
        `${kind[0].toUpperCase()}${kind.slice(1)} deleted successfully`
      )
      fetchDetails()
      return true
    } catch (error) {
      console.error(`Error while deleting ${kind}`, error)
      setItems(snapshot)
      toast.error(`Failed to delete ${kind}. Try again.`)
      return false
    }
  }

  // Merge a partial filter set (empty values clear a key) and reload page 1.
  const applyFilters = (patch = {}) => {
    const next = { ...filtersRef.current, ...patch }
    for (const key of Object.keys(next)) {
      if (next[key] === '' || next[key] == null) delete next[key]
    }
    filtersRef.current = next
    setFilters(next)
    return fetchDetails(1)
  }

  const clearFilters = () => {
    filtersRef.current = {}
    setFilters({})
    return fetchDetails(1)
  }

  const downloadReport = ({ from, to } = {}) => {
    const params = {}
    if (from) params.from = from
    if (to) params.to = to
    return downloadFile(paths.download, `${kind}-details.xlsx`, params)
  }

  return {
    items,
    loading,
    pagination,
    overview,
    fetchDetails,
    fetchOverview,
    add,
    edit,
    remove,
    downloadReport,
    filters,
    summary,
    applyFilters,
    clearFilters,
  }
}
