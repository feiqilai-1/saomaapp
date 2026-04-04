// 库存状态管理
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { inventoryApi } from '@/api/inventory'
import { ElMessage } from 'element-plus'

export const useInventoryStore = defineStore('inventory', () => {
  // ==================== 状态定义 ====================
  // 商品列表数据
  const inventoryList = ref([])
  // 加载状态
  const loading = ref(false)
  // 总记录数
  const total = ref(0)

  // ==================== 计算属性 ====================
  // 低库存商品（库存 <= 安全库存）
  const lowStockItems = computed(() => 
    inventoryList.value.filter(item => item.quantity <= (item.safeStock || 0))
  )

  // ==================== 操作方法 ====================
  /**
   * 获取库存列表
   * @param {Object} params - 查询参数
   */
  async function fetchInventoryList(params) {
    loading.value = true
    try {
      const response = await inventoryApi.getList(params)
      // 处理后端返回的数据格式
      inventoryList.value = response.data.data || response.data
      total.value = response.data.pagination.total
    } catch (error) {
      console.error('获取库存列表失败', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取预警列表
   * @param {number} categoryId - 分类ID
   */
  async function fetchAlert(categoryId) {
    loading.value = true
    try {
      const response = await inventoryApi.getAlert(categoryId)
      return response.data.data || response.data
    } catch (error) {
      console.error('获取预警列表失败', error)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建商品
   * @param {Object} data - 商品数据
   */
  async function createInventory(data) {
    try {
      const response = await inventoryApi.create(data)
      ElMessage.success('商品创建成功')
      return response.data
    } catch (error) {
      console.error('创建商品失败', error)
      throw error
    }
  }

  /**
   * 更新商品
   * @param {number} id - 商品ID
   * @param {Object} data - 要更新的字段
   */
  async function updateInventory(id, data) {
    try {
      const response = await inventoryApi.update(id, data)
      ElMessage.success('商品更新成功')
      return response.data
    } catch (error) {
      console.error('更新商品失败', error)
      throw error
    }
  }

  /**
   * 删除商品
   * @param {number} id - 商品ID
   */
  async function deleteInventory(id) {
    try {
      await inventoryApi.delete(id)
      ElMessage.success('商品删除成功')
      await fetchInventoryList()  // 刷新列表
    } catch (error) {
      console.error('删除商品失败', error)
      throw error
    }
  }

  /**
   * 调整库存
   * @param {number} id - 商品ID
   * @param {number} change - 调整数量
   * @param {string} remark - 调整备注
   */
  async function adjustStock(id, change, remark) {
    try {
      const response = await inventoryApi.adjustStock(id, change, remark)
      ElMessage.success('库存调整成功')
      await fetchInventoryList()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('调整库存失败', error)
      throw error
    }
  }

  // 返回所有状态和方法
  return {
    inventoryList,
    loading,
    total,
    lowStockItems,
    fetchInventoryList,
    fetchAlert,
    createInventory,
    updateInventory,
    deleteInventory,
    adjustStock
  }
})
