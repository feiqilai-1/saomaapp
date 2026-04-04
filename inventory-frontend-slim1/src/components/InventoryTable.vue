<!--
库存表格组件
功能：展示商品列表，支持搜索、筛选、分页
用法：<InventoryTable :data="list" :loading="loading" :total="total" :categories="cats" @search="handleSearch" @refresh="handleRefresh" />
-->
<template>
  <div class="inventory-table">
    <!-- 搜索栏 -->
    <el-card shadow="hover" class="search-card">
      <el-form class="search-form" :inline="true" :model="searchForm" @keyup.enter="handleSearch()">
        <div>
          <el-form-item label="商品名称">
            <el-input v-model="searchForm.name" placeholder="输入商品名称搜索" clearable />
          </el-form-item>
          <el-form-item label="分类">
            <el-select style="width: 130px" v-model="searchForm.categoryId" placeholder="全部" clearable>
              <el-option v-for="item in categories" :key="item.id" :label="item.name" :value="item.id" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item>
          <el-button type="primary" @click="handleSearch()">
            <el-icon>
              <Search />
            </el-icon>查询
          </el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-table v-loading="loading" :data="data" border stripe style="width: 100%" height="calc(100vh - 250px)">
      <el-table-column prop="name" width="80" label="图片">
        <template #default="{ row }">
          <div class="table-img">
            <img :src="getImageUrl(row.imageUrl)" alt="">
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="locatorCode" label="货架码" width="80" />
      <el-table-column prop="name" label="商品名称" min-width="250" />
      <el-table-column prop="quantity" label="库存" width="80" align="center">
        <template #default="{ row }">
          <el-tag :type="getStockStatus(row.quantity, row.safeStock).type" size="small">
            {{ row.quantity }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="safeStock" label="安全库存" width="80" align="center" />
      <el-table-column prop="category" label="分类" width="120">
        <template #default="{ row }">
          {{ row.category?.name || '-' }}
        </template>
      </el-table-column>
      <el-table-column prop="shopIds" label="店铺ID" width="200">
        <template #default="{ row }">
          <div v-if="row.shopIds && row.shopIds.length">
            <el-tag size="small" v-for="(id, idx) in row.shopIds" :key="idx" class="shop-tag">
              {{ idx }}: {{ id }}
            </el-tag>
          </div>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column prop="sku" label="条形码" width="80" />
      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button type="primary" link @click="handleView(row.id)">详情</el-button>
          <el-button type="success" link @click="handleEdit(row.id)">编辑</el-button>
          <el-button type="warning" link @click="handleAdjustStock(row)">调库存</el-button>
          <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination">
      <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :total="total"
        :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" @size-change="handleSizeChange"
        @current-change="handleCurrentChange" />
    </div>

    <!-- 库存调整弹窗 -->
    <StockAdjustDialog :visible="adjustDialogVisible" :inventory-id="currentId" :current-quantity="currentQuantity"
      @update:visible="adjustDialogVisible = $event" @success="handleAdjustSuccess" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox, ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { getStockStatus } from '@/utils/format'
import { useInventoryStore } from '@/stores/inventory'
import StockAdjustDialog from './StockAdjustDialog.vue'

// 组件属性
const props = defineProps({
  data: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  total: {
    type: Number,
    default: 0
  },
  categories: {
    type: Array,
    default: () => []
  }
})

// 组件事件
const emit = defineEmits(['search', 'refresh'])

// 路由实例
const router = useRouter()
// 库存状态管理
const inventoryStore = useInventoryStore()

// 分页参数
const currentPage = ref(1)
const pageSize = ref(20)

// 搜索表单
const searchForm = ref({
  name: '',
  categoryId: ''
})

// 调整库存弹窗相关
const adjustDialogVisible = ref(false)
const currentId = ref(null)
const currentQuantity = ref(0)

/**
 * 处理搜索
 */
const handleSearch = (val = 1) => {
  currentPage.value = val
  emit('search', {
    name: searchForm.value.name || undefined,
    categoryId: searchForm.value.categoryId || undefined,
    page: currentPage.value,
    limit: pageSize.value
  })
}

/**
 * 重置搜索
 */
const resetSearch = () => {
  searchForm.value = { name: '', categoryId: '' }
  handleSearch()
}

/**
 * 查看商品详情
 * @param {number} id - 商品ID
 */
const handleView = (id) => {
  router.push(`/inventory/${id}`)
}

/**
 * 编辑商品
 * @param {number} id - 商品ID
 */
const handleEdit = (id) => {
  router.push(`/inventory/${id}/edit`)
}

/**
 * 调整库存
 * @param {Object} row - 商品数据
 */
const handleAdjustStock = (row) => {
  currentId.value = row.id
  currentQuantity.value = row.quantity
  adjustDialogVisible.value = true
}

/**
 * 调整成功回调
 */
const handleAdjustSuccess = () => {
  emit('refresh')
}

/**
 * 删除商品
 * @param {Object} row - 商品数据
 */
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除商品 "${row.name}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await inventoryStore.deleteInventory(row.id)
    emit('refresh')
  }).catch(() => { })
}

/**
 * 每页条数变化
 * @param {number} val - 新的每页条数
 */
const handleSizeChange = (val) => {
  pageSize.value = val
  handleSearch()
}

/**
 * 当前页变化
 * @param {number} val - 新的页码
 */
const handleCurrentChange = (val) => {
  handleSearch(val)
}

const getImageUrl = url => {
  if (url.endsWith('@88h_88w_1e')) {
    return url.slice(0, -11)
  }
  return url
}
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
}
.search-form {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: -18px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.shop-tag {
  margin-right: 4px;
  margin-bottom: 2px;
}

.table-img {
  width: 80px;
  height: 80px;

  &>img {
    width: 100%;
  }
}
</style>
