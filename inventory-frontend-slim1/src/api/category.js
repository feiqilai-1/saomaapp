// 分类相关API
import apiClient from './index'

export const categoryApi = {
  /**
   * 获取所有分类
   */
  getAll() {
    return apiClient.get('/categories')
  },

  /**
   * 获取单个分类
   * @param {number} id - 分类ID
   */
  getById(id) {
    return apiClient.get(`/categories/${id}`)
  },

  /**
   * 创建分类
   * @param {Object} data - 分类数据 { name: string }
   */
  create(data) {
    return apiClient.post('/categories', data)
  },

  /**
   * 更新分类
   * @param {number} id - 分类ID
   * @param {Object} data - 要更新的字段
   */
  update(id, data) {
    return apiClient.patch(`/categories/${id}`, data)
  },

  /**
   * 删除分类
   * @param {number} id - 分类ID
   */
  delete(id) {
    return apiClient.delete(`/categories/${id}`)
  }
}
