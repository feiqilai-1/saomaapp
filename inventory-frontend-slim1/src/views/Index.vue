<!--
库存列表页面
功能：展示所有商品，支持搜索、筛选、分页
-->
<template>
    <div class="inventory-list">
        <!-- 库存预警卡片 -->
        <InventoryAlert :categories="categoryStore.categories" />
    </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useCategoryStore } from '@/stores/category'
import InventoryAlert from '@/components/InventoryAlert.vue'

// 状态管理
const categoryStore = useCategoryStore()


// 初始化加载数据
onMounted(() => {
    categoryStore.fetchCategories()
})
</script>

<style></style>