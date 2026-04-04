<template>
  <div class="order-list">
    <!-- 工具栏 -->
    <el-card class="toolbar-card">
      <el-form :inline="true" :model="filterForm" @keyup.enter="handleSearch">
        <el-form-item label="店铺">
          <el-select v-model="filterForm.shopIndex" placeholder="全部店铺" clearable style="width: 140px">
            <el-option label="店铺1" :value="0" />
            <el-option label="店铺2" :value="1" />
            <el-option label="店铺3" :value="2" />
          </el-select>
        </el-form-item>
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
          <el-select v-model="filterForm.isCancelled" placeholder="全部" clearable style="width: 120px">
            <el-option label="已处理" :value="false" />
            <el-option label="已撤销" :value="true" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
          <el-button type="success" @click="handleExport" :loading="exporting">
            <el-icon><Download /></el-icon>导出Excel
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 统计卡片（按店铺拆分） -->
    <el-row :gutter="20" class="stats-row">
      <el-col :span="8" v-for="stat in statistics" :key="stat.shopIndex">
        <el-card shadow="hover" class="stats-card">
          <div class="stats-header">{{ stat.shopName || `店铺${stat.shopIndex + 1}` }}</div>
          <div class="stats-content">
            <div class="stats-row-item">
              <span class="stats-label">订单:</span>
              <span class="stats-value">{{ stat.orderCount }}</span>
              <span class="stats-sub">成功{{ stat.successOrderCount }} 部分{{ stat.partialOrderCount }} 失败{{ stat.failedOrderCount }}</span>
            </div>
            <div class="stats-row-item">
              <span class="stats-label">商品:</span>
              <span class="stats-value">{{ stat.totalProductCount }}</span>
              <span class="stats-sub">成功{{ stat.successProductCount }} 失败{{ stat.failedProductCount }}</span>
            </div>
            <div class="stats-row-item">
              <span class="stats-label">到账:</span>
              <span class="stats-value money">{{ formatMoney(stat.totalActualAmount) }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 按天分组的订单列表 -->
    <div v-loading="loading" class="orders-container">
      <div v-for="group in groupedOrders" :key="group.date" class="date-group">
        <!-- 日期分隔线 -->
        <div class="date-header">
          <div class="date-line"></div>
          <div class="date-text">
            <span class="date">{{ formatDate(group.date) }}</span>
            <span class="weekday">{{ group.weekday }}</span>
          </div>
          <div class="date-line"></div>
        </div>

        <!-- 订单卡片列表 -->
        <div class="order-cards">
          <el-card 
            v-for="order in group.orders" 
            :key="order.orderId" 
            class="order-card"
            :class="getCardClass(order)"
            shadow="hover"
          >
            <!-- 订单头部 -->
            <div class="order-header">
              <div class="order-info">
                <span class="shop-name">{{ order.shopName || `店铺${order.shopIndex + 1}` }}</span>
                <span class="order-number">订单 #{{ order.daySeq }}</span>
                <span class="order-time">{{ order.orderTimeFmt }}</span>
                <el-tag :type="getStatusTag(order).type" size="small" class="order-status">
                  {{ getStatusTag(order).text }}
                </el-tag>
              </div>
              <div class="order-actions">
                <el-button 
                  v-if="!order.isCancelled" 
                  type="danger" 
                  plain 
                  size="small"
                  @click="handleCancelOrder(order)"
                  :loading="cancellingOrderId === order.orderId"
                >
                  撤回
                </el-button>
                <el-button 
                  v-else 
                  type="info" 
                  plain 
                  size="small"
                  disabled
                >
                  已撤回
                </el-button>
              </div>
            </div>

            <!-- 金额信息 -->
            <div class="amount-info">
              <span>金额: {{ formatMoney(order.customerPay) }}</span>
              <span class="commission">佣金: -{{ formatMoney(order.platformCommission) }}</span>
              <span class="actual">到账: {{ formatMoney(order.actualAmount) }}</span>
            </div>

            <!-- 商品列表 -->
            <div class="product-list">
              <div class="product-count">共 {{ order.productCount }} 件商品</div>
              <div 
                v-for="(product, idx) in order.products" 
                :key="idx" 
                class="product-item"
                :class="{ 'failed': product.deductionStatus === 0 }"
              >
                <div class="product-name">
                  <span class="status-icon" :class="product.deductionStatus === 1 ? 'success' : 'failed'">
                    {{ product.deductionStatus === 1 ? '✓' : '✗' }}
                  </span>
                  <span class="name-text">{{ product.productName }}</span>
                </div>
                <div class="product-detail">
                  <span class="product-quantity">数量: {{ product.quantity }}</span>
                  <span v-if="product.matchedSku" class="product-sku">SKU: {{ product.matchedSku }}</span>
                  <span v-if="product.errorMessage" class="error-message">
                    失败: {{ product.errorMessage }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 订单号 -->
            <div class="order-footer">
              <span class="order-id">📝 订单号: {{ order.orderId }}</span>
              <span v-if="order.cancelledAt" class="cancel-time">
                ↩️ 撤回时间: {{ formatDateTime(order.cancelledAt) }}
              </span>
            </div>
          </el-card>
        </div>
      </div>

      <!-- 空状态 -->
      <el-empty v-if="!loading && groupedOrders.length === 0" description="暂无订单记录" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { ordersApi } from '@/api/order'

// 状态
const loading = ref(false)
const exporting = ref(false)
const groupedOrders = ref([])
const statistics = ref([])
const cancellingOrderId = ref(null)

// 筛选表单
const filterForm = reactive({
  shopIndex: undefined,
  dateRange: [],
  isCancelled: undefined
})

// 格式化函数
const formatDate = (dateStr) => dayjs(dateStr).format('YYYY年MM月DD日')
const formatDateTime = (date) => dayjs(date).format('YYYY-MM-DD HH:mm:ss')
const formatMoney = (amount) => `¥${Number(amount || 0).toFixed(2)}`

// 获取卡片样式类
const getCardClass = (order) => {
  if (order.isCancelled) return 'card-cancelled'
  if (order.statusType === 'failed') return 'card-failed'
  if (order.statusType === 'partial') return 'card-partial'
  return 'card-success'
}

// 获取状态标签
const getStatusTag = (order) => {
  if (order.isCancelled) {
    return { type: 'info', text: '已撤回' }
  }
  switch (order.statusType) {
    case 'failed': return { type: 'danger', text: '失败' }
    case 'partial': return { type: 'warning', text: '部分成功' }
    default: return { type: 'success', text: '已处理' }
  }
}

// 获取订单列表
const fetchOrders = async () => {
  loading.value = true
  try {
    const params = {}
    if (filterForm.shopIndex !== undefined) {
      params.shopIndex = filterForm.shopIndex
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    if (filterForm.isCancelled !== undefined) {
      params.isCancelled = filterForm.isCancelled
    }
    
    const response = await ordersApi.getGrouped(params)
    groupedOrders.value = response.data.data.groups || []
  } catch (error) {
    console.error('获取订单列表失败', error)
    ElMessage.error('获取订单列表失败')
  } finally {
    loading.value = false
  }
}

// 获取统计数据
const fetchStatistics = async () => {
  try {
    const params = {}
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    if (filterForm.shopIndex !== undefined) {
      params.shopIndex = filterForm.shopIndex
    }
    
    const response = await ordersApi.getStatistics(params)
    statistics.value = response.data.data || []
  } catch (error) {
    console.error('获取统计数据失败', error)
  }
}

// 搜索
const handleSearch = () => {
  fetchOrders()
  fetchStatistics()
}

// 重置
const resetSearch = () => {
  filterForm.shopIndex = undefined
  filterForm.dateRange = []
  filterForm.isCancelled = undefined
  fetchOrders()
  fetchStatistics()
}

// 导出Excel
const handleExport = async () => {
  exporting.value = true
  try {
    const params = {}
    if (filterForm.shopIndex !== undefined) {
      params.shopIndex = filterForm.shopIndex
    }
    if (filterForm.dateRange && filterForm.dateRange.length === 2) {
      params.startDate = filterForm.dateRange[0]
      params.endDate = filterForm.dateRange[1]
    }
    
    const response = await ordersApi.exportOrders(params)
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `orders_${Date.now()}.xlsx`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出失败', error)
    ElMessage.error('导出失败')
  } finally {
    exporting.value = false
  }
}

// 撤回订单
const handleCancelOrder = (order) => {
  ElMessageBox.confirm(
    `确定撤回订单 #${order.daySeq}（${order.shopName}）吗？撤回后将恢复该订单所有商品的库存。`,
    '撤回订单',
    {
      confirmButtonText: '确定撤回',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(async () => {
    cancellingOrderId.value = order.orderId
    try {
      await ordersApi.cancelOrder(order.orderId, order.shopIndex, '手动撤回')
      ElMessage.success('订单已撤回，库存已恢复')
      await fetchOrders()
      await fetchStatistics()
    } catch (error) {
      console.error('撤回失败', error)
      ElMessage.error(error.response?.data?.message || '撤回失败')
    } finally {
      cancellingOrderId.value = null
    }
  }).catch(() => {})
}

// 初始化
onMounted(() => {
  fetchOrders()
  fetchStatistics()
})
</script>

<style scoped>
.order-list {
  padding: 20px;
}

.toolbar-card {
  margin-bottom: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stats-card {
  text-align: center;
}

.stats-header {
  font-size: 16px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
}

.stats-content {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stats-row-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stats-label {
  font-size: 13px;
  color: #909399;
}

.stats-value {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.stats-value.money {
  color: #e6a23c;
}

.stats-sub {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

.orders-container {
  max-height: calc(100vh - 380px);
  overflow-y: auto;
  padding-right: 8px;
}

.date-group {
  margin-bottom: 32px;
}

.date-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.date-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #e4e7ed, transparent);
}

.date-text {
  padding: 0 16px;
  font-size: 14px;
  color: #909399;
}

.date-text .date {
  font-weight: 500;
  color: #303133;
  margin-right: 8px;
}

.order-cards {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.order-card {
  border-left: 4px solid;
  transition: all 0.3s;
}

.card-success {
  border-left-color: #67c23a;
}

.card-partial {
  border-left-color: #e6a23c;
}

.card-failed {
  border-left-color: #f56c6c;
}

.card-cancelled {
  border-left-color: #909399;
  opacity: 0.8;
}

.card-cancelled .order-number {
  text-decoration: line-through;
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #ebeef5;
}

.order-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.shop-name {
  font-size: 14px;
  font-weight: 500;
  color: #409eff;
  background: #ecf5ff;
  padding: 2px 8px;
  border-radius: 4px;
}

.order-number {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.order-time {
  font-size: 14px;
  color: #909399;
}

.amount-info {
  display: flex;
  gap: 24px;
  margin-bottom: 12px;
  padding: 8px 12px;
  background-color: #f5f7fa;
  border-radius: 6px;
  font-size: 13px;
}

.amount-info .commission {
  color: #f56c6c;
}

.amount-info .actual {
  color: #67c23a;
  font-weight: 500;
}

.product-list {
  margin-bottom: 12px;
}

.product-count {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.product-item {
  padding: 8px 0;
  border-bottom: 1px dashed #f0f0f0;
}

.product-item:last-child {
  border-bottom: none;
}

.product-item.failed {
  background-color: #fef0f0;
  margin: 0 -8px;
  padding: 8px;
  border-radius: 4px;
}

.product-name {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 4px;
}

.status-icon {
  font-size: 14px;
  font-weight: bold;
  width: 18px;
  flex-shrink: 0;
}

.status-icon.success {
  color: #67c23a;
}

.status-icon.failed {
  color: #f56c6c;
}

.name-text {
  flex: 1;
  font-size: 14px;
  color: #303133;
  word-break: break-all;
  line-height: 1.4;
}

.product-detail {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-left: 26px;
  font-size: 12px;
  color: #909399;
}

.product-sku {
  color: #67c23a;
}

.error-message {
  color: #f56c6c;
}

.order-footer {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #909399;
}

.order-id {
  font-family: monospace;
}

.cancel-time {
  color: #909399;
}
</style>