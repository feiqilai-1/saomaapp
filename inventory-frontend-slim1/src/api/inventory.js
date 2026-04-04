// 库存相关API
import apiClient from './index'

export const inventoryApi = {
  /**
   * 获取商品列表
   * @param {Object} params - 查询参数
   * @param {string} params.name - 商品名称模糊查询
   * @param {number} params.categoryId - 分类ID筛选
   * @param {number} params.skip - 跳过的记录数
   * @param {number} params.limit - 返回数量
   */
  getList(params) {
    return apiClient.get('/inventory/', { params })
  },

  /**
   * 获取低库存商品
   * @param {number} categoryId - 分类ID（可选）
   */
  getAlert(categoryId) {
    return apiClient.get('/inventory/alert', { params: { categoryId } })
  },

  /**
   * 获取单个商品
   * @param {number} id - 商品ID
   */
  getById(id) {
    return apiClient.get(`/inventory/getOne/${id}`)
  },

  /**
   * 创建商品
   * @param {Object} data - 商品数据
   */
  create(data) {
    return apiClient.post('/inventory/', data)
  },

  /**
   * 更新商品
   * @param {number} id - 商品ID
   * @param {Object} data - 要更新的字段
   */
  update(id, data) {
    return apiClient.patch(`/inventory/update/${id}`, data)
  },

  /**
   * 删除商品
   * @param {number} id - 商品ID
   */
  delete(id) {
    return apiClient.delete(`/inventory/delete/${id}`)
  },

  /**
   * 手动调整库存
   * @param {number} id - 商品ID
   * @param {number} change - 调整数量（正数入库，负数出库）
   * @param {string} remark - 调整备注
   */
  adjustStock(id, change, remark = '') {
    return apiClient.post(`/inventory/adjust/${id}`, { change, remark })
  },

  /**
   * 批量扣减库存（用于自动化扣减）
   * @param {Object} data - 扣减数据
   * @param {number} data.shopIndex - 店铺索引
   * @param {Array} data.orders - 订单列表
   */
  deductStock(data) {
    return apiClient.post('/inventory/deduct', data)
  },

  /**
 * 获取异常列表
 * @param {Object} params - 查询参数
 */
  getExceptions(params) {
    return apiClient.get('/inventory/exceptions', { params })
  },

  /**
   * 获取异常详情
   * @param {number} id - 异常ID
   */
  getExceptionById(id) {
    return apiClient.get(`/inventory/exceptions/${id}`)
  },

  /**
   * 处理异常
   * @param {number} id - 异常ID
   * @param {Object} data - 处理数据
   */
  processException(id, data) {
    return apiClient.post(`/inventory/exceptions/${id}/process`, data)
  },

  /**
   * 获取扣减日志
   * @param {Object} params - 查询参数
   */
  getDeductionLogs(params) {
    return apiClient.get('/inventory/deduction-logs', { params })
  },

  /**
   * 获取扣减日志统计
   */
  getDeductionLogStats() {
    return apiClient.get('/inventory/deduction-logs/stats')
  }
}
