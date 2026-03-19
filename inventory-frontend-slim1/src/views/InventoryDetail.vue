<!--
商品详情页面
功能：查看商品详细信息
-->
<template>
  <div class="inventory-detail">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>
            <el-icon><InfoFilled /></el-icon>
            商品详情
          </span>
          <div>
            <el-button type="primary" @click="handleEdit">编辑</el-button>
            <el-button @click="router.back()">返回</el-button>
          </div>
        </div>
      </template>

      <div v-if="item" class="detail-content">
        <!-- 商品信息 -->
        <el-descriptions :column="2" border>
          <el-descriptions-item label="ID">{{ item.id }}</el-descriptions-item>
          <el-descriptions-item label="SKU">{{ item.sku }}</el-descriptions-item>
          <el-descriptions-item label="商品名称" :span="2">{{ item.name }}</el-descriptions-item>
          <el-descriptions-item label="当前库存">
            <el-tag :type="getStockStatus(item.quantity, item.safeStock).type">
              {{ item.quantity }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="安全库存">{{ item.safeStock }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ item.category?.name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDateTime(item.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatDateTime(item.updatedAt) }}</el-descriptions-item>
        </el-descriptions>

        <!-- 店铺ID信息 -->
        <div class="section">
          <h3>店铺ID</h3>
          <el-table :data="shopIdTableData" border stripe>
            <el-table-column prop="index" label="店铺索引" width="120">
              <template #default="{ row }">
                店铺 {{ row.index }}
              </template>
            </el-table-column>
            <el-table-column prop="id" label="店铺ID" />
          </el-table>
        </div>

        <!-- 商品图片 -->
        <div class="section" v-if="item.imageUrl">
          <h3>商品图片</h3>
          <el-image
            :src="item.imageUrl"
            fit="contain"
            class="detail-image"
            :preview-src-list="[item.imageUrl]"
          />
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <el-button type="warning" @click="handleAdjustStock">
            调整库存
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 库存调整弹窗 -->
    <StockAdjustDialog
      :visible="adjustDialogVisible"
      :inventory-id="item?.id"
      :current-quantity="item?.quantity"
      @update:visible="adjustDialogVisible = $event"
      @success="handleAdjustSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'
import { useCategoryStore } from '@/stores/category'
import { formatDateTime, getStockStatus } from '@/utils/format'
import StockAdjustDialog from '@/components/StockAdjustDialog.vue'

// 路由实例
const route = useRoute()
const router = useRouter()
const categoryStore = useCategoryStore()

// 商品ID
const id = route.params.id

// 状态
const loading = ref(false)
const item = ref(null)
const adjustDialogVisible = ref(false)

// 店铺ID表格数据
const shopIdTableData = computed(() => {
  if (!item.value?.shopIds || !item.value.shopIds.length) return []
  return item.value.shopIds.map((id, index) => ({
    index,
    id: id || '-'
  }))
})

/**
 * 获取商品详情
 */
const fetchDetail = async () => {
  loading.value = true
  try {
    const response = await inventoryApi.getById(id)
    item.value = response.data.data || response.data
  } catch (error) {
    console.error('获取商品详情失败', error)
    ElMessage.error('获取商品详情失败')
    router.back()
  } finally {
    loading.value = false
  }
}

/**
 * 编辑商品
 */
const handleEdit = () => {
  router.push(`/inventory/${id}/edit`)
}

/**
 * 调整库存
 */
const handleAdjustStock = () => {
  adjustDialogVisible.value = true
}

/**
 * 调整成功回调
 */
const handleAdjustSuccess = () => {
  fetchDetail()
}

// 初始化加载数据
onMounted(() => {
  fetchDetail()
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.inventory-detail {
  max-width: 1000px;
  margin: 0 auto;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header span {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-content {
  padding: 20px 0;
}

.section {
  margin-top: 30px;
}

.section h3 {
  margin-bottom: 15px;
  font-size: 16px;
  font-weight: 600;
}

.detail-image {
  max-width: 300px;
  max-height: 300px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
}

.action-buttons {
  margin: 30px 0;
  display: flex;
  justify-content: flex-end;
}
</style>
