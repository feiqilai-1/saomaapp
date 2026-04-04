<!--
扣减日志查询页面
功能：查看自动扣减库存的日志记录
-->
<template>
  <div class="deduction-logs">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">总扣减次数</div>
            <div class="stats-value">{{ stats.total || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">成功次数</div>
            <div class="stats-value stats-success">{{ stats.success || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">失败次数</div>
            <div class="stats-value stats-failed">{{ stats.failed || 0 }}</div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-item">
            <div class="stats-label">今日扣减</div>
            <div class="stats-value stats-today">{{ stats.today || 0 }}</div>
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
          <el-select v-model="filterForm.status" placeholder="全部" clearable style="width: 100px">
            <el-option label="成功" :value="1" />
            <el-option label="失败" :value="0" />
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

    <!-- 日志列表 -->
    <el-card>
      <el-table
        v-loading="loading"
        :data="tableData"
        row-key="id"
        border
        stripe
        style="width: 100%"
        :tree-props="{children: 'children', hasChildren: 'hasChildren'}"
      >
        <el-table-column prop="deductTime" label="扣减时间" width="250">
          <template #default="{ row }">
            {{ formatDateTime(row.deductTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="orderId" label="订单号" width="180" show-overflow-tooltip />
        <el-table-column prop="productId" label="商品ID" width="150" show-overflow-tooltip />
        <el-table-column prop="matchedSku" label="匹配SKU" width="120" />
        <el-table-column prop="matchedName" label="商品名称" min-width="200" show-overflow-tooltip />
        <el-table-column prop="quantity" label="数量" width="80" align="center" />
        <el-table-column prop="shopIndex" label="店铺" width="80" align="center">
          <template #default="{ row }">
            店铺 {{ row.shopIndex }}
          </template>
        </el-table-column>
        <el-table-column prop="beforeStock" label="扣减前" width="80" align="center" />
        <el-table-column prop="afterStock" label="扣减后" width="80" align="center" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '成功' : '失败' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="errorMessage" label="失败原因" min-width="200" show-overflow-tooltip />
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'
import { formatDateTime } from '@/utils/format'

// 状态
const loading = ref(false)
const logList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)

// 统计信息
const stats = ref({
  total: 0,
  success: 0,
  failed: 0,
  today: 0
})

// 筛选表单
const filterForm = reactive({
  dateRange: [],
  status: undefined
})

const tableData = computed(() => {
  const orderMap = {}
      logList.value.map(item => {
        if(!orderMap[item.orderId]) {
          orderMap[item.orderId] = [{...item, id: item.orderId}]
        }else{
          orderMap[item.orderId].push(item)
        }
      })
      return Object.keys(orderMap).map(item => ({...orderMap[item][0], children: orderMap[item].slice(1)}))
})

/**
 * 加载日志列表
 */
const loadLogs = async () => {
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
    
    const response = await inventoryApi.getDeductionLogs(params)
    const data = response.data.data
    logList.value = data.items
    total.value = data.total
  } catch (error) {
    console.error('加载日志失败', error)
    ElMessage.error('加载日志失败')
  } finally {
    loading.value = false
  }
}

/**
 * 加载统计数据
 */
const loadStats = async () => {
  try {
    const response = await inventoryApi.getDeductionLogStats()
    stats.value = response.data.data
  } catch (error) {
    console.error('加载统计失败', error)
  }
}

/**
 * 搜索
 */
const handleSearch = () => {
  currentPage.value = 1
  loadLogs()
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
 * 分页变化
 */
const handleSizeChange = (val) => {
  pageSize.value = val
  loadLogs()
}

const handleCurrentChange = (val) => {
  currentPage.value = val
  loadLogs()
}

// 初始化
onMounted(() => {
  loadLogs()
  loadStats()
})
</script>

<style scoped>
.deduction-logs {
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
  color: #409EFF;
}

.stats-success {
  color: #67C23A;
}

.stats-failed {
  color: #F56C6C;
}

.stats-today {
  color: #E6A23C;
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