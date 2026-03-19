<!--
异常处理弹窗组件
功能：处理异常订单，支持匹配商品或忽略
-->
<template>
  <el-dialog
    v-model="dialogVisible"
    title="处理异常订单"
    width="600px"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="100px"
    >
      <!-- 异常信息展示 -->
      <el-card shadow="never" class="info-card" body-style="padding: 15px;">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="订单号">{{ exceptionData?.orderId }}</el-descriptions-item>
          <el-descriptions-item label="商品ID">{{ exceptionData?.productId }}</el-descriptions-item>
          <el-descriptions-item label="商品名称" :span="2">{{ exceptionData?.productName }}</el-descriptions-item>
          <el-descriptions-item label="需要扣减">{{ exceptionData?.quantity }} 件</el-descriptions-item>
          <el-descriptions-item label="错误类型">
            <el-tag :type="getErrorTypeTag(exceptionData?.errorType)" size="small">
              {{ getErrorTypeText(exceptionData?.errorType) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="错误信息" :span="2">{{ exceptionData?.errorMessage }}</el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 处理方式选择 -->
      <el-form-item label="处理方式" prop="action">
        <el-radio-group v-model="form.action">
          <el-radio-button value="match">匹配替代商品</el-radio-button>
          <el-radio-button value="ignore">忽略此商品</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <!-- 匹配商品搜索（仅在匹配模式下显示） -->
      <template v-if="form.action === 'match'">
        <el-form-item label="搜索商品" prop="searchKeyword">
          <el-input
            v-model="searchKeyword"
            placeholder="输入商品名称或SKU搜索"
            clearable
            @keyup.enter="searchProducts"
          >
            <template #append>
              <el-button :icon="Search" @click="searchProducts" />
            </template>
          </el-input>
        </el-form-item>

        <!-- 搜索结果列表 -->
        <el-form-item label="选择商品" prop="matchedInventoryId" v-if="searchResults.length > 0">
          <el-table
            :data="searchResults"
            border
            stripe
            size="small"
            highlight-current-row
            @current-change="handleSelectProduct"
          >
            <el-table-column prop="sku" label="SKU" width="120" />
            <el-table-column prop="name" label="商品名称" min-width="200" show-overflow-tooltip />
            <el-table-column prop="quantity" label="当前库存" width="100" align="center" />
            <el-table-column prop="shopIds" label="店铺ID" width="150">
              <template #default="{ row }">
                {{ row.shopIds?.[exceptionData?.shopIndex] || '-' }}
              </template>
            </el-table-column>
          </el-table>
        </el-form-item>
      </template>

      <!-- 备注 -->
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="form.remark"
          type="textarea"
          rows="3"
          placeholder="请输入处理备注（可选）"
        />
      </el-form-item>
    </el-form>

    <template #footer>
      <span class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确认处理
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'

const props = defineProps({
  visible: Boolean,
  exceptionData: Object
})

const emit = defineEmits(['update:visible', 'success'])

// 弹窗显隐
const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// 表单引用
const formRef = ref()
const submitting = ref(false)
const searchKeyword = ref('')
const searchResults = ref([])

// 表单数据
const form = ref({
  action: 'match',
  matchedInventoryId: null,
  remark: ''
})

// 表单验证规则
const rules = {
  action: [
    { required: true, message: '请选择处理方式', trigger: 'change' }
  ],
  matchedInventoryId: [
    { 
      required: true, 
      message: '请选择要匹配的商品',
      trigger: 'change',
      validator: (rule, value) => {
        if (form.value.action === 'match' && !value) {
          return false
        }
        return true
      }
    }
  ]
}

// 错误类型映射
const errorTypeMap = {
  'not_found': { text: '未找到商品', tag: 'danger' },
  'stock_error': { text: '库存不足', tag: 'warning' },
  'other': { text: '其他错误', tag: 'info' }
}

const getErrorTypeTag = (type) => errorTypeMap[type]?.tag || 'info'
const getErrorTypeText = (type) => errorTypeMap[type]?.text || type

/**
 * 搜索商品
 */
const searchProducts = async () => {
  if (!searchKeyword.value) {
    ElMessage.warning('请输入搜索关键词')
    return
  }

  try {
    const response = await inventoryApi.getList({ 
      name: searchKeyword.value,
      limit: 20 
    })
    searchResults.value = response.data.data || response.data
  } catch (error) {
    console.error('搜索商品失败', error)
    ElMessage.error('搜索商品失败')
  }
}

/**
 * 选择商品
 */
const handleSelectProduct = (product) => {
  form.value.matchedInventoryId = product?.id || null
}

/**
 * 提交处理
 */
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        const params = {
          action: form.value.action,
          remark: form.value.remark
        }
        
        if (form.value.action === 'match') {
          params.matchedInventoryId = form.value.matchedInventoryId
        }

        await inventoryApi.processException(props.exceptionData.id, params)
        
        ElMessage.success('处理成功')
        dialogVisible.value = false
        emit('success')
      } catch (error) {
        console.error('处理异常失败', error)
        ElMessage.error(error.response?.data?.message || '处理失败')
      } finally {
        submitting.value = false
      }
    }
  })
}

/**
 * 关闭弹窗
 */
const handleClose = () => {
  form.value = {
    action: 'match',
    matchedInventoryId: null,
    remark: ''
  }
  searchKeyword.value = ''
  searchResults.value = []
}
</script>

<style scoped>
.info-card {
  margin-bottom: 20px;
}
</style>