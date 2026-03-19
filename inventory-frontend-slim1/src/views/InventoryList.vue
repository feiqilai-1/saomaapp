<!--
库存列表页面
功能：展示所有商品，支持搜索、筛选、分页
-->
<template>
  <div class="inventory-list">
    <!-- 库存预警卡片 -->
    <InventoryAlert :categories="categoryStore.categories" />

    <!-- 库存表格组件 -->
    <InventoryTable
      :data="inventoryStore.inventoryList"
      :loading="inventoryStore.loading"
      :total="inventoryStore.total"
      :categories="categoryStore.categories"
      @search="handleSearch"
      @refresh="handleRefresh"
    />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useInventoryStore } from '@/stores/inventory'
import { useCategoryStore } from '@/stores/category'
import InventoryTable from '@/components/InventoryTable.vue'
import InventoryAlert from '@/components/InventoryAlert.vue'

import { inventoryApi } from '@/api/inventory'

// 状态管理
const inventoryStore = useInventoryStore()
const categoryStore = useCategoryStore()

/**
 * 处理搜索
 * @param {Object} params - 搜索参数
 */
const handleSearch = (params) => {
  inventoryStore.fetchInventoryList(params)
}

/**
 * 刷新列表
 */
const handleRefresh = () => {
  inventoryStore.fetchInventoryList()
}

// 初始化加载数据
onMounted(() => {
  inventoryStore.fetchInventoryList()
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.inventory-list {
  padding: 0;
}
</style>
