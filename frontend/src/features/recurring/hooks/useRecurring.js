import { useCallback, useState } from 'react'
import toast from 'react-hot-toast'
import axiosInstance from '../../../shared/utils/axiosInstance'
import { API_PATHS } from '../../../shared/utils/apiPaths'
import { invalidateDashboard } from '../../../shared/utils/dashboardCache'

// Recurring rules. The API also creates any transactions that came due while the
// user was away; `created` reports how many so we can tell them.
export const useRecurring = () => {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const announce = (created) => {
    if (created > 0) {
      invalidateDashboard()
      toast.success(
        `Added ${created} scheduled transaction${created === 1 ? '' : 's'}`
      )
    }
  }

  const fetchItems = useCallback(async () => {
    try {
      const res = await axiosInstance.get(API_PATHS.RECURRING.LIST)
      setItems(res.data?.items ?? [])
      announce(res.data?.created ?? 0)
    } catch (error) {
      console.error('Failed to fetch recurring items', error)
      toast.error('Failed to load recurring items')
    } finally {
      setLoading(false)
    }
  }, [])

  const request = async (call, okMessage, failMessage) => {
    try {
      const res = await call()
      toast.success(okMessage)
      announce(res.data?.created ?? 0)
      await fetchItems()
      return true
    } catch (error) {
      toast.error(error.response?.data?.message || failMessage)
      return false
    }
  }

  const create = (values) =>
    request(
      () => axiosInstance.post(API_PATHS.RECURRING.CREATE, values),
      'Recurring item added',
      'Error adding recurring item'
    )

  const update = (id, values, okMessage = 'Recurring item updated') =>
    request(
      () => axiosInstance.patch(API_PATHS.RECURRING.UPDATE(id), values),
      okMessage,
      'Error updating recurring item'
    )

  const remove = (id) =>
    request(
      () => axiosInstance.delete(API_PATHS.RECURRING.DELETE(id)),
      'Recurring item deleted',
      'Failed to delete recurring item'
    )

  return { items, loading, fetchItems, create, update, remove }
}
