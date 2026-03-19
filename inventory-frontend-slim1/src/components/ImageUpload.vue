<!--
图片上传组件
功能：上传商品图片，显示预览，支持删除
用法：<ImageUpload v-model="imageUrl" />
-->
<template>
  <div class="image-upload">
    <!-- Element Plus上传组件 -->
    <el-upload
      class="avatar-uploader"
      action="#"
      :show-file-list="false"
      :http-request="handleUpload"
      :before-upload="beforeUpload"
    >
      <!-- 图片预览区域 -->
      <img v-if="imageUrl" :src="imageUrl" class="avatar" />
      <!-- 上传图标 -->
      <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
    </el-upload>
    <!-- 图片操作按钮 -->
    <div v-if="imageUrl" class="image-actions">
      <el-button type="danger" link @click="handleRemove">删除</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { uploadApi } from '@/api/upload'

// 组件属性
const props = defineProps({
  // 双向绑定的图片URL
  modelValue: {
    type: String,
    default: ''
  }
})

// 组件事件
const emit = defineEmits(['update:modelValue'])

// 当前图片URL
const imageUrl = ref(props.modelValue)

/**
 * 上传前验证
 * @param {File} file - 选择的文件
 * @returns {boolean} 是否允许上传
 */
const beforeUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5

  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过5MB')
    return false
  }
  return true
}

/**
 * 自定义上传方法
 * @param {Object} options - 上传选项，包含file对象
 */
const handleUpload = async (options) => {
  try {
    const response = await uploadApi.uploadImage(options.file)
    const url = response.data.data.url
    imageUrl.value = url
    emit('update:modelValue', url)
    ElMessage.success('上传成功')
  } catch (error) {
    console.error('上传失败', error)
    ElMessage.error('上传失败')
  }
}

/**
 * 删除图片
 */
const handleRemove = () => {
  imageUrl.value = ''
  emit('update:modelValue', '')
}
</script>

<style scoped>
.avatar-uploader {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
  width: 100px;
  height: 100px;
}

.avatar-uploader:hover {
  border-color: var(--el-color-primary);
}

.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 100px;
  height: 100px;
  text-align: center;
  line-height: 100px;
}

.avatar {
  width: 100px;
  height: 100px;
  display: block;
  object-fit: cover;
}

.image-actions {
  margin-top: 8px;
  text-align: center;
}
</style>
