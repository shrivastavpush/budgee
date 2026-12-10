import { API_PATHS } from './apiPaths'
import api from './apiClient'

const uploadImage = async (imageFile) => {
  const formData = new FormData()

  //Append image file to formdata
  formData.append('image', imageFile)

  try {
    // No Content-Type: the browser adds multipart/form-data with its boundary.
    const response = await api.post(API_PATHS.IMAGE.UPLOAD_IMAGE, formData)
    return response.data
  } catch (error) {
    console.error('Error uploading the image', error)
    throw error
  }
}

export default uploadImage
