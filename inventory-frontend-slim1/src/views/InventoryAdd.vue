<!--
新增商品页面
功能：创建新商品
-->
<template>
  <div class="inventory-add">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>
            <el-icon><Plus /></el-icon>
            新增商品
          </span>
          <el-button @click="router.back()">返回</el-button>
        </div>
      </template>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        label-position="right"
        status-icon
      >
        <!-- SKU -->
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="SKU" prop="sku">
              <el-input
                v-model="form.sku"
                placeholder="请输入商品SKU，唯一标识"
                clearable
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="商品名称" prop="name">
              <el-input
                v-model="form.name"
                placeholder="请输入商品名称"
                type="textarea"
                :rows="2"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 库存信息 -->
        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="初始库存" prop="quantity">
              <el-input-number
                v-model="form.quantity"
                :min="0"
                :max="999999"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="安全库存" prop="safeStock">
              <el-input-number
                v-model="form.safeStock"
                :min="0"
                :max="999999"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="分类" prop="categoryId">
              <el-select 
                v-model="form.categoryId" 
                placeholder="请选择分类"
                clearable
                style="width: 100%"
              >
                <el-option
                  v-for="item in categoryStore.categories"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 店铺ID数组 -->
        <el-form-item label="店铺ID" prop="shopIds">
          <div class="shop-ids-container">
            <div v-for="(id, index) in form.shopIds" :key="index" class="shop-id-item">
              <el-input
                v-model="form.shopIds[index]"
                :placeholder="`店铺${index + 1} ID`"
                style="width: 200px; margin-right: 10px;"
              />
              <el-button type="danger" circle size="small" @click="removeShopId(index)">
                <el-icon><Minus /></el-icon>
              </el-button>
            </div>
            <el-button type="primary" plain @click="addShopId">
              <el-icon><Plus /></el-icon>添加店铺ID
            </el-button>
            <div class="form-tip">shopIds[0]代表第一个店铺，shopIds[1]代表第二个店铺，以此类推</div>
          </div>
        </el-form-item>

        <!-- 商品图片 -->
        <el-form-item label="商品图片">
          <ImageUpload v-model="form.imageUrl" />
        </el-form-item>

        <!-- 提交按钮 -->
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">
            提交
          </el-button>
          <el-button @click="router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Minus } from '@element-plus/icons-vue'
import { useInventoryStore } from '@/stores/inventory'
import { useCategoryStore } from '@/stores/category'
import ImageUpload from '@/components/ImageUpload.vue'

// 路由实例
const router = useRouter()
// 状态管理
const inventoryStore = useInventoryStore()
const categoryStore = useCategoryStore()

// 表单引用
const formRef = ref()
// 提交状态
const submitting = ref(false)

// 表单数据
const form = reactive({
  sku: '',
  name: '',
  quantity: 0,
  safeStock: 0,
  categoryId: null,
  shopIds: ['', '', ''],  // 默认三个店铺ID，可编辑
  imageUrl: ''
})

// 表单验证规则
const rules = {
  sku: [
    { required: true, message: '请输入SKU', trigger: 'blur' },
    { min: 3, max: 50, message: 'SKU长度在3-50个字符之间', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' }
  ],
  quantity: [
    { required: true, message: '请输入初始库存', trigger: 'blur' },
    { type: 'number', min: 0, message: '库存不能小于0', trigger: 'blur' }
  ],
  safeStock: [
    { required: true, message: '请输入安全库存', trigger: 'blur' },
    { type: 'number', min: 0, message: '安全库存不能小于0', trigger: 'blur' }
  ]
}

/**
 * 添加店铺ID输入框
 */
const addShopId = () => {
  form.shopIds.push('')
}

/**
 * 删除店铺ID输入框
 * @param {number} index - 要删除的索引
 */
const removeShopId = (index) => {
  form.shopIds.splice(index, 1)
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
        // 过滤掉空字符串的店铺ID
        const submitData = {
          ...form,
          shopIds: form.shopIds.filter(id => id.trim() !== '')
        }
        await inventoryStore.createInventory(submitData)
        router.push('/inventory')
      } catch (error) {
        console.error('创建失败', error)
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
.inventory-add {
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

.shop-ids-container {
  width: 100%;
}

.shop-id-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}
</style>
