<!--
库存预警组件
功能：显示低库存商品列表，支持分类筛选
-->
<template>
  <el-card shadow="hover" class="alert-card">
    <template #header>
      <div class="card-header">
        <span>
          <el-icon><Warning /></el-icon>
          库存预警
        </span>
        <div class="header-right">
          <!-- 分类筛选 -->
          <el-select 
            v-model="categoryId" 
            placeholder="全部分类" 
            clearable 
            size="small"
            style="width: 120px; margin-right: 10px;"
            @change="handleCategoryChange"
          >
            <el-option
              v-for="item in categories"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
          <el-badge :value="alertList.length" :hidden="alertList.length === 0" type="danger" />
        </div>
      </div>
    </template>

    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="3" animated />
    </div>

    <el-empty v-else-if="alertList.length === 0" description="暂无库存预警" />

    <el-table v-else :data="alertList" border stripe size="small">
      <el-table-column prop="sku" label="条形码" width="120" />
      <el-table-column prop="name" label="商品名称" min-width="200" show-overflow-tooltip />
      <el-table-column prop="quantity" label="当前库存" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.quantity === 0 ? 'danger' : 'warning'" size="small">
            {{ row.quantity }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="safeStock" label="安全库存" width="100" align="center" />
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleView(row.id)">查看</el-button>
          <el-button type="warning" link @click="handleAdjust(row)">调整</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 库存调整弹窗 -->
    <StockAdjustDialog
      :visible="adjustDialogVisible"
      :inventory-id="currentId"
      :current-quantity="currentQuantity"
      @update:visible="adjustDialogVisible = $event"
      @success="handleAdjustSuccess"
    />
  </el-card>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Warning } from '@element-plus/icons-vue'
import { useInventoryStore } from '@/stores/inventory'
import StockAdjustDialog from './StockAdjustDialog.vue'

const props = defineProps({
  categories: {
    type: Array,
    default: () => []
  }
})

const router = useRouter()
const inventoryStore = useInventoryStore()

// 筛选分类ID
const categoryId = ref('')
// 预警列表数据
const alertList = ref([])
// 加载状态
const loading = ref(false)

// 调整库存相关
const adjustDialogVisible = ref(false)
const currentId = ref(null)
const currentQuantity = ref(0)

/**
 * 加载预警数据
 */
const loadAlert = async () => {
  loading.value = true
  try {
    alertList.value = await inventoryStore.fetchAlert(categoryId.value || undefined)
  } finally {
    loading.value = false
  }
}

/**
 * 分类变化时重新加载
 */
const handleCategoryChange = () => {
  loadAlert()
}

/**
 * 查看商品详情
 * @param {number} id - 商品ID
 */
const handleView = (id) => {
  router.push(`/inventory/${id}`)
}

/**
 * 调整库存
 * @param {Object} row - 商品数据
 */
const handleAdjust = (row) => {
  currentId.value = row.id
  currentQuantity.value = row.quantity
  adjustDialogVisible.value = true
}

/**
 * 调整成功回调
 */
const handleAdjustSuccess = () => {
  loadAlert()
  inventoryStore.fetchInventoryList() // 刷新主列表
}

// 监听库存变化（可选）
watch(() => inventoryStore.inventoryList, () => {
  loadAlert()
}, { deep: true })

// 初始化加载
loadAlert()
</script>

<style scoped>
.alert-card {
  margin-bottom: 20px;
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

.header-right {
  display: flex;
  align-items: center;
}

.loading-container {
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
