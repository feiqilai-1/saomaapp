// 图片上传API
import apiClient from './index'

export const uploadApi = {
  /**
   * 上传图片
   * @param {File} file - 图片文件
   * @returns {Promise} 返回图片URL
   */
  uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}
