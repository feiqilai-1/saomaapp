<!--
库存调整弹窗组件
功能：弹出对话框，调整商品库存（入库/出库）
用法：<StockAdjustDialog :visible="show" :inventory-id="id" :current-quantity="qty" @success="handleSuccess" />
-->
<template>
  <!-- 对话框 -->
  <el-dialog
    :model-value="visible"
    title="调整库存"
    width="500px"
    @update:model-value="handleUpdateVisible"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="100px"
    >
      <!-- 商品ID（只读） -->
      <el-form-item label="商品ID">
        <el-input :model-value="inventoryId" disabled />
      </el-form-item>
      
      <!-- 当前库存（只读） -->
      <el-form-item label="当前库存">
        <el-input-number
          :model-value="currentQuantity"
          disabled
          :min="0"
          style="width: 100%"
        />
      </el-form-item>

      <!-- 调整类型：入库/出库 -->
      <el-form-item label="调整类型">
        <el-radio-group v-model="adjustType">
          <el-radio-button value="in">入库</el-radio-button>
          <el-radio-button value="out">出库</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <!-- 调整数量 -->
      <el-form-item label="调整数量" prop="change">
        <el-input-number
          v-model="form.change"
          :min="1"
          :max="adjustType === 'out' ? currentQuantity : 9999"
          :precision="0"
          style="width: 100%"
        />
      </el-form-item>

      <!-- 调整备注 -->
      <el-form-item label="备注" prop="remark">
        <el-input
          v-model="form.remark"
          type="textarea"
          rows="3"
          placeholder="请输入调整原因"
        />
      </el-form-item>

      <!-- 提示信息 -->
      <el-form-item>
        <el-alert
          :type="alertType"
          :closable="false"
          :show-icon="true"
        >
          {{ alertMessage }}
        </el-alert>
      </el-form-item>
    </el-form>

    <!-- 对话框底部按钮 -->
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="handleUpdateVisible(false)">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确认调整
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useInventoryStore } from '@/stores/inventory'

// 组件属性
const props = defineProps({
  // 是否显示弹窗
  visible: {
    type: Boolean,
    default: false
  },
  // 商品ID
  inventoryId: {
    type: Number,
    required: true
  },
  // 当前库存数量
  currentQuantity: {
    type: Number,
    required: true
  }
})

// 组件事件
const emit = defineEmits(['update:visible', 'success'])

// 库存状态管理
const inventoryStore = useInventoryStore()

// 表单引用
const formRef = ref()
// 提交状态
const submitting = ref(false)

// 调整类型：in=入库，out=出库
const adjustType = ref('in')

// 表单数据
const form = ref({
  change: 1,    // 调整数量
  remark: ''    // 调整备注
})

// 表单验证规则
const rules = {
  change: [
    { required: true, message: '请输入调整数量', trigger: 'blur' },
    { type: 'number', min: 1, message: '调整数量必须大于0', trigger: 'blur' }
  ]
}

// 计算属性：控制对话框显隐
const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// 计算属性：提示信息
const alertMessage = computed(() => {
  const after = adjustType.value === 'in' 
    ? props.currentQuantity + form.value.change
    : props.currentQuantity - form.value.change
  
  if (adjustType.value === 'out' && form.value.change > props.currentQuantity) {
    return `⚠️ 出库数量超过当前库存，将导致库存为负！调整后库存：${after}`
  }
  return `调整后库存将变为：${after}`
})

// 计算属性：提示类型
const alertType = computed(() => {
  if (adjustType.value === 'out' && form.value.change > props.currentQuantity) {
    return 'error'
  }
  return 'info'
})

// 监听调整类型，重置数量
watch(adjustType, () => {
  form.value.change = 1
})

/**
 * 处理对话框显隐变化
 * @param {boolean} val - 是否显示
 */
const handleUpdateVisible = (val) => {
  emit('update:visible', val)
}

/**
 * 提交表单
 */
const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        // 计算调整值（入库为正，出库为负）
        const change = adjustType.value === 'in' ? form.value.change : -form.value.change
        // 调用API调整库存
        await inventoryStore.adjustStock(
          props.inventoryId,
          change,
          form.value.remark || `${adjustType.value === 'in' ? '入库' : '出库'}调整`
        )
        // 关闭弹窗
        handleUpdateVisible(false)
        // 触发成功事件
        emit('success')
      } catch (error) {
        console.error('库存调整失败', error)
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
  // 重置表单
  form.value.change = 1
  form.value.remark = ''
  adjustType.value = 'in'
}
</script>
