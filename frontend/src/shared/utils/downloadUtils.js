import axiosInstance from './axiosInstance'
import { notify } from './notify'

export const downloadFile = async (url, filename, params) => {
  try {
    const response = await axiosInstance.get(url, {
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
