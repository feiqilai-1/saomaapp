<!--
异常订单处理页面
功能：查看和处理扣减失败的异常订单
-->
<template>
  <div class="exception-list">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">待处理异常</div>
            <div class="stats-value stats-pending">{{ stats.pending || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">今日新增</div>
            <div class="stats-value stats-today">{{ stats.today || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">已处理</div>
            <div class="stats-value stats-processed">{{ stats.processed || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">已忽略</div>
            <div class="stats-value stats-ignored">{{ stats.ignored || 0 }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 筛选栏 -->
    <el-card class="filter-card">
      <el-form :inline="true" :model="filterForm" @keyup.enter="handleSearch">
        <el-form-item label="日期范围">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            clearable
          />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 120px">
            <el-option label="待处理" :value="0" />
            <el-option label="已处理" :value="1" />
            <el-option label="已忽略" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>查询
          </el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 异常列表 -->
    <el-card>
      <el-table
        v-loading="loading"
        :data="exceptionList"
        border
        stripe
        style="width: 100%"
      >
        <el-table-column type="index" width="50" label="#" />
        <el-table-column prop="orderId" label="订单号" width="180" show-overflow-tooltip />
        <el-table-column prop="productId" label="商品ID" width="150" show-overflow-tooltip />
        <el-table-column prop="productName" label="商品名称" min-width="250" show-overflow-tooltip />
        <el-table-column prop="quantity" label="数量" width="80" align="center" />
        <el-table-column prop="shopIndex" label="店铺索引" width="80" align="center">
          <template #default="{ row }">
            店铺 {{ row.shopIndex }}
          </template>
        </el-table-column>
        <el-table-column prop="errorType" label="错误类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getErrorTypeTag(row.errorType)" size="small">
              {{ getErrorTypeText(row.errorType) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusTag(row.status)" size="small">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="发生时间" width="160">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button 
              v-if="row.status === 0" 
              type="primary" 
              link 
              @click="handleProcess(row)"
            >
              处理
            </el-button>
            <el-button 
              v-else 
              type="info" 
              link 
              disabled
            >
              已处理
            </el-button>
            <el-button type="primary" link @click="handleViewDetail(row)">
              详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <!-- 异常处理弹窗 -->
    <ExceptionProcessDialog
      v-model:visible="dialogVisible"
      :exception-data="currentException"
      @success="handleProcessSuccess"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'
import { formatDateTime } from '@/utils/format'
import ExceptionProcessDialog from '@/components/ExceptionProcessDialog.vue'

// 状态
const loading = ref(false)
const exceptionList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const dialogVisible = ref(false)
const currentException = ref(null)

// 统计信息
const stats = ref({
  pending: 0,
  today: 0,
  processed: 0,
  ignored: 0
})

// 筛选表单
const filterForm = reactive({
  dateRange: [],
  status: undefined
})

// 错误类型映射
const errorTypeMap = {
  'not_found': { text: '未找到商品', tag: 'danger' },
  'stock_error': { text: '库存不足', tag: 'warning' },
  'other': { text: '其他错误', tag: 'info' }
}

const getErrorTypeTag = (type) => errorTypeMap[type]?.tag || 'info'
const getErrorTypeText = (type) => errorTypeMap[type]?.text || type

// 状态映射
const statusMap = {
  0: { text: '待处理', tag: 'danger' },
  1: { text: '已处理', tag: 'success' },
  2: { text: '已忽略', tag: 'info' }
}

const getStatusTag = (status) => statusMap[status]?.tag || 'info'
const getStatusText = (status) => statusMap[status]?.text || status

/**
 * 加载异常列表
 */
const loadExceptions = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: pageSize.value,
      status: filterForm.status
    }
    
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    
    const response = await inventoryApi.getExceptions(params)
    const data = response.data.data
    exceptionList.value = data.items
    total.value = data.total
  } catch (error) {
    console.error('加载异常列表失败', error)
    ElMessage.error('加载异常列表失败')
  } finally {
    loading.value = false
  }
}

/**
 * 加载统计数据
 */
const loadStats = async () => {
  try {
    // 这里需要后端提供统计数据接口
    // 暂时模拟数据
    stats.value = {
      pending: exceptionList.value.filter(item => item.status === 0).length,
      today: exceptionList.value.filter(item => {
        const today = new Date().toDateString()
        return new Date(item.createdAt).toDateString() === today
      }).length,
      processed: exceptionList.value.filter(item => item.status === 1).length,
      ignored: exceptionList.value.filter(item => item.status === 2).length
    }
  } catch (error) {
    console.error('加载统计数据失败', error)
  }
}

/**
 * 搜索
 */
const handleSearch = () => {
  currentPage.value = 1
  loadExceptions()
}

/**
 * 重置搜索
 */
const resetSearch = () => {
  filterForm.dateRange = []
  filterForm.status = undefined
  handleSearch()
}

/**
 * 处理异常
 */
const handleProcess = (row) => {
  currentException.value = row
  dialogVisible.value = true
}

/**
 * 查看详情
 */
const handleViewDetail = (row) => {
  ElMessage.info(`详情功能开发中，异常ID: ${row.id}`)
}

/**
 * 处理成功回调
 */
const handleProcessSuccess = () => {
  loadExceptions()
  loadStats()
}

/**
 * 分页变化
 */
const handleSizeChange = (val) => {
  pageSize.value = val
  loadExceptions()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  loadExceptions()
}

// 初始化
onMounted(() => {
  loadExceptions()
})

// 监听列表变化更新统计
watch(exceptionList, () => {
  loadStats()
}, { deep: true })
</script>

<style scoped>
.exception-list {
  padding: 0;
}

.stats-cards {
  margin-bottom: 20px;
}

.stats-card {
  text-align: center;
}

.stats-item {
  padding: 10px 0;
}

.stats-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stats-value {
  font-size: 28px;
  font-weight: bold;
}

.stats-pending {
  color: #F56C6C;
}

.stats-today {
  color: #E6A23C;
}

.stats-processed {
  color: #67C23A;
}

.stats-ignored {
  color: #909399;
}

.filter-card {
  margin-bottom: 20px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>