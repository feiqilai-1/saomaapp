<!--
分类管理页面
功能：展示所有分类，支持增删改
-->
<template>
  <div class="category-list">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>
            <el-icon><Collection /></el-icon>
            分类管理
          </span>
          <!-- 新增分类按钮 -->
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增分类
          </el-button>
        </div>
      </template>

      <!-- 分类列表表格 -->
      <el-table
        :data="categoryStore.categories"
        border
        stripe
        v-loading="categoryStore.loading"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="分类名称" />
        <el-table-column prop="createdAt" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDateTime(row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 分类编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="400px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="80px"
      >
        <el-form-item label="名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSave" :loading="submitting">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Collection, Plus } from '@element-plus/icons-vue'
import { useCategoryStore } from '@/stores/category'
import { formatDateTime } from '@/utils/format'

// 分类状态管理
const categoryStore = useCategoryStore()

// 对话框显隐
const dialogVisible = ref(false)
// 对话框标题
const dialogTitle = ref('新增分类')
// 当前编辑的ID
const editingId = ref(null)
// 提交状态
const submitting = ref(false)
// 表单引用
const formRef = ref()

// 表单数据
const form = ref({
  name: ''
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 50, message: '长度在1-50个字符', trigger: 'blur' }
  ]
}

/**
 * 新增分类
 */
const handleAdd = () => {
  dialogTitle.value = '新增分类'
  editingId.value = null
  form.value = { name: '' }
  dialogVisible.value = true
}

/**
 * 编辑分类
 * @param {Object} row - 分类数据
 */
const handleEdit = (row) => {
  dialogTitle.value = '编辑分类'
  editingId.value = row.id
  form.value = { name: row.name }
  dialogVisible.value = true
}

/**
 * 删除分类
 * @param {Object} row - 分类数据
 */
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除分类 "${row.name}" 吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    await categoryStore.deleteCategory(row.id)
  }).catch(() => {})
}

/**
 * 保存分类
 */
const handleSave = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        if (editingId.value) {
          // 更新
          await categoryStore.updateCategory(editingId.value, form.value)
        } else {
          // 新增
          await categoryStore.createCategory(form.value)
        }
        dialogVisible.value = false
      } catch (error) {
        console.error('保存失败', error)
      } finally {
        submitting.value = false
      }
    }
  })
}

// 初始化加载分类数据
onMounted(() => {
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.category-list {
  max-width: 800px;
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
</style>
