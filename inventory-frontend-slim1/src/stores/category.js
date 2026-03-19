// 分类状态管理
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { categoryApi } from '@/api/category'
import { ElMessage } from 'element-plus'

export const useCategoryStore = defineStore('category', () => {
  // ==================== 状态定义 ====================
  // 分类列表
  const categories = ref([])
  // 加载状态
  const loading = ref(false)

  // ==================== 操作方法 ====================
  /**
   * 获取所有分类
   */
  async function fetchCategories() {
    loading.value = true
    try {
      const response = await categoryApi.getAll()
      categories.value = response.data.data || response.data
    } catch (error) {
      console.error('获取分类失败', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建分类
   * @param {Object} data - 分类数据 { name: string }
   */
  async function createCategory(data) {
    try {
      const response = await categoryApi.create(data)
      ElMessage.success('分类创建成功')
      await fetchCategories()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('创建分类失败', error)
      throw error
    }
  }

  /**
   * 更新分类
   * @param {number} id - 分类ID
   * @param {Object} data - 要更新的字段
   */
  async function updateCategory(id, data) {
    try {
      const response = await categoryApi.update(id, data)
      ElMessage.success('分类更新成功')
      await fetchCategories()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('更新分类失败', error)
      throw error
    }
  }

  /**
   * 删除分类
   * @param {number} id - 分类ID
   */
  async function deleteCategory(id) {
    try {
      await categoryApi.delete(id)
      ElMessage.success('分类删除成功')
      await fetchCategories()  // 刷新列表
    } catch (error) {
      console.error('删除分类失败', error)
      throw error
    }
  }

  // 返回所有状态和方法
  return {
    categories,
    loading,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory
  }
})
