import apiClient from './index'

export const ordersApi = {
  /**
   * 获取按天分组的订单列表
   */
  getGrouped(params) {
    return apiClient.get('/orders', { params })
  },

  /**
   * 获取统计摘要
   */
  getStatistics(params) {
    return apiClient.get('/orders/statistics', { params })
  },

  /**
   * 撤回订单
   */
  cancelOrder(orderId, shopIndex, remark) {
    return apiClient.post('/orders/cancel', { orderId, shopIndex, remark })
  },

  /**
   * 导出订单Excel
   */
  exportOrders(params) {
    return apiClient.get('/orders/export', { 
      params,
      responseType: 'blob'
    })
  }
}