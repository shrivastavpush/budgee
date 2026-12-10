import api from './apiClient'
import { notify } from '@/shared/utils/notify.js'

export const downloadFile = async (url, filename, params) => {
  try {
    const response = await api.get(url, {
      responseType: 'blob',
      params,
    })

    const blobUrl = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = blobUrl
    link.setAttribute('download', filename)
    document.body.appendChild(link)
    link.click()
    link.parentNode.removeChild(link)
    window.URL.revokeObjectURL(blobUrl)

    return true
  } catch (error) {
    console.error('Error downloading file:', error)
    notify.error(error, "Couldn't download the file. Try again.")
    return false
  }
}
