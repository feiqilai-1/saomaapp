#!/usr/bin/env python3
"""
精简版库存管理系统 - 完整前端项目生成脚本
功能：自动生成完整的 Vue 3 + Element Plus 前端项目代码
运行方式：python generate_inventory_frontend_complete.py

生成的项目包含所有必要的视图组件：
- InventoryList.vue    - 商品列表页
- InventoryAdd.vue     - 新增商品页
- InventoryDetail.vue  - 商品详情页
- InventoryEdit.vue    - 编辑商品页
- CategoryList.vue     - 分类管理页
- 以及所有公共组件和配置

作者：AI Assistant
日期：2026-03-16
"""

import os
import json
import shutil

# ==================== 配置区域 ====================
# 项目根目录名称
BASE_DIR = "inventory-frontend-slim1"

# ==================== 文件内容映射 ====================
files = {
    # ------------------------------------------------------------
    # 根目录配置文件
    # ------------------------------------------------------------
    
    ".env": """# 环境变量配置文件
# VITE_前缀的变量会在前端代码中通过 import.meta.env 访问

# API请求的基础路径，开发环境下会通过vite代理转发
VITE_API_BASE_URL=/api

# 应用标题
VITE_APP_TITLE=库存管理系统
""",

    "index.html": """<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>库存管理系统</title>
  </head>
  <body>
    <div id="app"></div>
    <!-- 引入main.js作为应用入口 -->
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
""",

    "package.json": json.dumps({
        "name": "inventory-frontend-slim1",
        "version": "1.0.0",
        "description": "精简版库存管理系统前端",
        "type": "module",
        "scripts": {
            "dev": "vite",
            "build": "vite build",
            "preview": "vite preview"
        },
        "dependencies": {
            "vue": "^3.4.0",
            "vue-router": "^4.2.0",
            "pinia": "^2.1.0",
            "element-plus": "^2.4.0",
            "@element-plus/icons-vue": "^2.1.0",
            "axios": "^1.6.0",
            "dayjs": "^1.11.0"
        },
        "devDependencies": {
            "@vitejs/plugin-vue": "^5.0.0",
            "vite": "^5.0.0"
        }
    }, indent=2),

    "vite.config.js": """// Vite配置文件
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  // 插件配置
  plugins: [vue()],
  
  // 路径别名配置
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')  // @ 指向 src 目录
    }
  },
  
  // 开发服务器配置
  server: {
    port: 5173,  // 开发服务器端口
    // 代理配置：解决跨域问题
    proxy: {
      '/api': {
        target: 'http://localhost:3000',  // 后端服务器地址
        changeOrigin: true
      }
    }
  }
})
""",

    # ------------------------------------------------------------
    # src 目录入口文件
    # ------------------------------------------------------------
    
    "src/main.js": """// 应用入口文件
import { createApp } from 'vue'           // 创建Vue应用
import { createPinia } from 'pinia'       // 创建Pinia状态管理
import ElementPlus from 'element-plus'     // Element Plus UI库
import 'element-plus/dist/index.css'       // Element Plus样式
import * as ElementPlusIconsVue from '@element-plus/icons-vue'  // 图标库
import App from './App.vue'                // 根组件
import router from './router'              // 路由配置

// 创建Vue应用实例
const app = createApp(App)

// 注册所有Element Plus图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 安装插件
app.use(createPinia())  // 状态管理
app.use(router)         // 路由
app.use(ElementPlus)    // UI库

// 挂载应用到DOM
app.mount('#app')
""",

    "src/App.vue": """<!-- 应用根组件 -->
<template>
  <div class="app">
    <el-container>
      <!-- 页面头部 -->
      <el-header class="header">
        <div class="header-left">
          <h2>{{ title }}</h2>
        </div>
        <div class="header-right">
          <!-- 库存预警图标，显示低库存商品数量 -->
          <el-badge :value="alertCount" :hidden="alertCount === 0" type="danger">
            <el-button :icon="Warning" circle @click="goToAlerts" />
          </el-badge>
        </div>
      </el-header>
      
      <el-container>
        <!-- 左侧导航菜单 -->
        <el-aside width="200px" class="aside">
          <el-menu
            :default-active="activeMenu"
            class="menu"
            router  <!-- 启用路由模式，点击菜单会自动跳转 -->
          >
            <el-menu-item index="/">
              <el-icon><HomeFilled /></el-icon>
              <span>首页</span>
            </el-menu-item>
            <el-menu-item index="/inventory">
              <el-icon><Goods /></el-icon>
              <span>库存列表</span>
            </el-menu-item>
            <el-menu-item index="/inventory/add">
              <el-icon><Plus /></el-icon>
              <span>新增商品</span>
            </el-menu-item>
            <el-menu-item index="/categories">
              <el-icon><Collection /></el-icon>
              <span>分类管理</span>
            </el-menu-item>
          </el-menu>
        </el-aside>
        
        <!-- 主要内容区域 -->
        <el-main class="main">
          <!-- 路由出口，当前路由对应的组件会渲染在这里 -->
          <router-view />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Warning, HomeFilled, Goods, Plus, Collection } from '@element-plus/icons-vue'
import { useInventoryStore } from './stores/inventory'

// 路由实例
const route = useRoute()
const router = useRouter()

// 库存状态管理
const inventoryStore = useInventoryStore()

// 应用标题，从环境变量读取
const title = import.meta.env.VITE_APP_TITLE || '库存管理系统'

// 当前激活的菜单项，根据路由路径自动匹配
const activeMenu = computed(() => route.path)

// 低库存商品数量
const alertCount = computed(() => inventoryStore.lowStockItems.length)

// 跳转到预警页面
const goToAlerts = () => {
  router.push('/inventory?alert=true')
}
</script>

<style>
/* 全局样式 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 头部样式 */
.header {
  background-color: #409eff;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  height: 60px;
  flex-shrink: 0;
}

.header h2 {
  color: white;
  margin: 0;
  font-size: 20px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

/* 侧边栏样式 */
.aside {
  background-color: #f5f7fa;
  border-right: 1px solid #e4e7ed;
  height: calc(100vh - 60px);
  overflow-y: auto;
  flex-shrink: 0;
}

.menu {
  border-right: none;
  height: 100%;
}

/* 主要内容区样式 */
.main {
  background-color: #f0f2f5;
  padding: 20px;
  height: calc(100vh - 60px);
  overflow-y: auto;
  flex: 1;
}
</style>
""",

    # ------------------------------------------------------------
    # 路由配置
    # ------------------------------------------------------------
    
    "src/router/index.js": """// Vue Router配置文件
import { createRouter, createWebHistory } from 'vue-router'
import InventoryList from '@/views/InventoryList.vue'

// 路由配置
const routes = [
  {
    path: '/',
    name: 'home',
    component: InventoryList,  // 首页直接使用库存列表组件
    meta: { title: '首页' }
  },
  {
    path: '/inventory',
    name: 'inventory',
    component: () => import('@/views/InventoryList.vue'),  // 路由懒加载
    meta: { title: '库存列表' }
  },
  {
    path: '/inventory/add',
    name: 'inventory-add',
    component: () => import('@/views/InventoryAdd.vue'),
    meta: { title: '新增商品' }
  },
  {
    path: '/inventory/:id',
    name: 'inventory-detail',
    component: () => import('@/views/InventoryDetail.vue'),
    meta: { title: '商品详情' }
  },
  {
    path: '/inventory/:id/edit',
    name: 'inventory-edit',
    component: () => import('@/views/InventoryEdit.vue'),
    meta: { title: '编辑商品' }
  },
  {
    path: '/categories',
    name: 'categories',
    component: () => import('@/views/CategoryList.vue'),
    meta: { title: '分类管理' }
  }
]

// 创建路由实例
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),  // 使用HTML5历史模式
  routes
})

// 路由守卫：设置页面标题
router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title} - ${import.meta.env.VITE_APP_TITLE || '库存管理系统'}`
  next()
})

export default router
""",

    # ------------------------------------------------------------
    # API模块
    # ------------------------------------------------------------
    
    "src/api/index.js": """// Axios配置文件
import axios from 'axios'
import { ElMessage } from 'element-plus'

// 创建axios实例
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',  // 基础URL
  timeout: 10000,  // 请求超时时间
  headers: {
    'Content-Type': 'application/json'
  }
})

// 响应拦截器：统一处理错误
apiClient.interceptors.response.use(
  (response) => {
    // 请求成功，直接返回响应
    return response
  },
  (error) => {
    // 请求失败，统一错误处理
    if (error.response) {
      // 服务器返回了错误状态码
      switch (error.response.status) {
        case 400:
          ElMessage.error(error.response.data?.message || '请求参数错误')
          break
        case 401:
          ElMessage.error('未授权，请登录')
          break
        case 403:
          ElMessage.error('禁止访问')
          break
        case 404:
          ElMessage.error('请求的资源不存在')
          break
        case 500:
          ElMessage.error('服务器内部错误')
          break
        default:
          ElMessage.error(`请求失败: ${error.message}`)
      }
    } else if (error.request) {
      // 请求已发送但未收到响应
      ElMessage.error('网络连接失败，请检查网络')
    }
    return Promise.reject(error)
  }
)

export default apiClient
""",

    "src/api/inventory.js": """// 库存相关API
import apiClient from './index'

export const inventoryApi = {
  /**
   * 获取商品列表
   * @param {Object} params - 查询参数
   * @param {string} params.name - 商品名称模糊查询
   * @param {number} params.categoryId - 分类ID筛选
   * @param {number} params.skip - 跳过的记录数
   * @param {number} params.limit - 返回数量
   */
  getList(params) {
    return apiClient.get('/inventory/', { params })
  },

  /**
   * 获取低库存商品
   * @param {number} categoryId - 分类ID（可选）
   */
  getAlert(categoryId) {
    return apiClient.get('/inventory/alert', { params: { categoryId } })
  },

  /**
   * 获取单个商品
   * @param {number} id - 商品ID
   */
  getById(id) {
    return apiClient.get(`/inventory/${id}`)
  },

  /**
   * 创建商品
   * @param {Object} data - 商品数据
   */
  create(data) {
    return apiClient.post('/inventory/', data)
  },

  /**
   * 更新商品
   * @param {number} id - 商品ID
   * @param {Object} data - 要更新的字段
   */
  update(id, data) {
    return apiClient.patch(`/inventory/${id}`, data)
  },

  /**
   * 删除商品
   * @param {number} id - 商品ID
   */
  delete(id) {
    return apiClient.delete(`/inventory/${id}`)
  },

  /**
   * 手动调整库存
   * @param {number} id - 商品ID
   * @param {number} change - 调整数量（正数入库，负数出库）
   * @param {string} remark - 调整备注
   */
  adjustStock(id, change, remark = '') {
    return apiClient.post(`/inventory/${id}/adjust`, null, {
      params: { change, remark }
    })
  },

  /**
   * 批量扣减库存（用于自动化扣减）
   * @param {Object} data - 扣减数据
   * @param {number} data.shopIndex - 店铺索引
   * @param {Array} data.orders - 订单列表
   */
  deductStock(data) {
    return apiClient.post('/inventory/deduct', data)
  }
}
""",

    "src/api/category.js": """// 分类相关API
import apiClient from './index'

export const categoryApi = {
  /**
   * 获取所有分类
   */
  getAll() {
    return apiClient.get('/categories')
  },

  /**
   * 获取单个分类
   * @param {number} id - 分类ID
   */
  getById(id) {
    return apiClient.get(`/categories/${id}`)
  },

  /**
   * 创建分类
   * @param {Object} data - 分类数据 { name: string }
   */
  create(data) {
    return apiClient.post('/categories', data)
  },

  /**
   * 更新分类
   * @param {number} id - 分类ID
   * @param {Object} data - 要更新的字段
   */
  update(id, data) {
    return apiClient.patch(`/categories/${id}`, data)
  },

  /**
   * 删除分类
   * @param {number} id - 分类ID
   */
  delete(id) {
    return apiClient.delete(`/categories/${id}`)
  }
}
""",

    "src/api/upload.js": """// 图片上传API
import apiClient from './index'

export const uploadApi = {
  /**
   * 上传图片
   * @param {File} file - 图片文件
   * @returns {Promise} 返回图片URL
   */
  uploadImage(file) {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post('/upload/image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}
""",

    # ------------------------------------------------------------
    # Pinia状态管理
    # ------------------------------------------------------------
    
    "src/stores/inventory.js": """// 库存状态管理
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { inventoryApi } from '@/api/inventory'
import { ElMessage } from 'element-plus'

export const useInventoryStore = defineStore('inventory', () => {
  // ==================== 状态定义 ====================
  // 商品列表数据
  const inventoryList = ref([])
  // 加载状态
  const loading = ref(false)
  // 总记录数
  const total = ref(0)

  // ==================== 计算属性 ====================
  // 低库存商品（库存 <= 安全库存）
  const lowStockItems = computed(() => 
    inventoryList.value.filter(item => item.quantity <= (item.safeStock || 0))
  )

  // ==================== 操作方法 ====================
  /**
   * 获取库存列表
   * @param {Object} params - 查询参数
   */
  async function fetchInventoryList(params) {
    loading.value = true
    try {
      const response = await inventoryApi.getList(params)
      // 处理后端返回的数据格式
      inventoryList.value = response.data.data || response.data
      total.value = inventoryList.value.length
    } catch (error) {
      console.error('获取库存列表失败', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 获取预警列表
   * @param {number} categoryId - 分类ID
   */
  async function fetchAlert(categoryId) {
    loading.value = true
    try {
      const response = await inventoryApi.getAlert(categoryId)
      return response.data.data || response.data
    } catch (error) {
      console.error('获取预警列表失败', error)
      return []
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建商品
   * @param {Object} data - 商品数据
   */
  async function createInventory(data) {
    try {
      const response = await inventoryApi.create(data)
      ElMessage.success('商品创建成功')
      return response.data
    } catch (error) {
      console.error('创建商品失败', error)
      throw error
    }
  }

  /**
   * 更新商品
   * @param {number} id - 商品ID
   * @param {Object} data - 要更新的字段
   */
  async function updateInventory(id, data) {
    try {
      const response = await inventoryApi.update(id, data)
      ElMessage.success('商品更新成功')
      return response.data
    } catch (error) {
      console.error('更新商品失败', error)
      throw error
    }
  }

  /**
   * 删除商品
   * @param {number} id - 商品ID
   */
  async function deleteInventory(id) {
    try {
      await inventoryApi.delete(id)
      ElMessage.success('商品删除成功')
      await fetchInventoryList()  // 刷新列表
    } catch (error) {
      console.error('删除商品失败', error)
      throw error
    }
  }

  /**
   * 调整库存
   * @param {number} id - 商品ID
   * @param {number} change - 调整数量
   * @param {string} remark - 调整备注
   */
  async function adjustStock(id, change, remark) {
    try {
      const response = await inventoryApi.adjustStock(id, change, remark)
      ElMessage.success('库存调整成功')
      await fetchInventoryList()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('调整库存失败', error)
      throw error
    }
  }

  // 返回所有状态和方法
  return {
    inventoryList,
    loading,
    total,
    lowStockItems,
    fetchInventoryList,
    fetchAlert,
    createInventory,
    updateInventory,
    deleteInventory,
    adjustStock
  }
})
""",

    "src/stores/category.js": """// 分类状态管理
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { categoryApi } from '@/api/category'
import { ElMessage } from 'element-plus'

export const useCategoryStore = defineStore('category', () => {
  // ==================== 状态定义 ====================
  // 分类列表
  const categories = ref([])
  // 加载状态
  const loading = ref(false)

  // ==================== 操作方法 ====================
  /**
   * 获取所有分类
   */
  async function fetchCategories() {
    loading.value = true
    try {
      const response = await categoryApi.getAll()
      categories.value = response.data.data || response.data
    } catch (error) {
      console.error('获取分类失败', error)
    } finally {
      loading.value = false
    }
  }

  /**
   * 创建分类
   * @param {Object} data - 分类数据 { name: string }
   */
  async function createCategory(data) {
    try {
      const response = await categoryApi.create(data)
      ElMessage.success('分类创建成功')
      await fetchCategories()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('创建分类失败', error)
      throw error
    }
  }

  /**
   * 更新分类
   * @param {number} id - 分类ID
   * @param {Object} data - 要更新的字段
   */
  async function updateCategory(id, data) {
    try {
      const response = await categoryApi.update(id, data)
      ElMessage.success('分类更新成功')
      await fetchCategories()  // 刷新列表
      return response.data
    } catch (error) {
      console.error('更新分类失败', error)
      throw error
    }
  }

  /**
   * 删除分类
   * @param {number} id - 分类ID
   */
  async function deleteCategory(id) {
    try {
      await categoryApi.delete(id)
      ElMessage.success('分类删除成功')
      await fetchCategories()  // 刷新列表
    } catch (error) {
      console.error('删除分类失败', error)
      throw error
    }
  }

  // 返回所有状态和方法
  return {
    categories,
    loading,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory
  }
})
""",

    # ------------------------------------------------------------
    # 工具函数
    # ------------------------------------------------------------
    
    "src/utils/format.js": """// 格式化工具函数
import dayjs from 'dayjs'

/**
 * 格式化日期时间
 * @param {string|Date} date - 日期
 * @returns {string} 格式化后的字符串 YYYY-MM-DD HH:mm:ss
 */
export function formatDateTime(date) {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

/**
 * 格式化日期
 * @param {string|Date} date - 日期
 * @returns {string} 格式化后的字符串 YYYY-MM-DD
 */
export function formatDate(date) {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD')
}

/**
 * 格式化金额
 * @param {number} amount - 金额
 * @returns {string} 格式化后的字符串 ¥xxx.xx
 */
export function formatMoney(amount) {
  if (amount === null || amount === undefined) return '-'
  return `¥${Number(amount).toFixed(2)}`
}

/**
 * 获取库存状态
 * @param {number} quantity - 当前库存
 * @param {number} safeStock - 安全库存
 * @returns {Object} 状态对象 { type: 'success'|'warning'|'danger', text: string }
 */
export function getStockStatus(quantity, safeStock) {
  if (quantity === 0) {
    return { type: 'danger', text: '缺货' }
  }
  if (quantity <= (safeStock || 0)) {
    return { type: 'warning', text: '低库存' }
  }
  return { type: 'success', text: '正常' }
}
""",

    # ------------------------------------------------------------
    # 公共组件
    # ------------------------------------------------------------
    
    "src/components/ImageUpload.vue": """<!--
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
""",

    "src/components/StockAdjustDialog.vue": """<!--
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
""",

    "src/components/InventoryTable.vue": """<!--
库存表格组件
功能：展示商品列表，支持搜索、筛选、分页
用法：<InventoryTable :data="list" :loading="loading" :total="total" :categories="cats" @search="handleSearch" @refresh="handleRefresh" />
-->
<template>
  <div class="inventory-table">
    <!-- 搜索栏 -->
    <el-card shadow="hover" class="search-card">
      <el-form :inline="true" :model="searchForm" @keyup.enter="handleSearch">
        <el-form-item label="商品名称">
          <el-input
            v-model="searchForm.name"
            placeholder="输入商品名称搜索"
            clearable
          />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="searchForm.categoryId" placeholder="全部" clearable>
            <el-option
              v-for="item in categories"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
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

    <!-- 表格 -->
    <el-table
      v-loading="loading"
      :data="data"
      border
      stripe
      style="width: 100%"
    >
      <el-table-column type="index" width="50" label="#" />
      <el-table-column prop="sku" label="SKU" width="120" />
      <el-table-column prop="name" label="商品名称" min-width="250" show-overflow-tooltip />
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

    <!-- 库存调整弹窗 -->
    <StockAdjustDialog
      :visible="adjustDialogVisible"
      :inventory-id="currentId"
      :current-quantity="currentQuantity"
      @update:visible="adjustDialogVisible = $event"
      @success="handleAdjustSuccess"
    />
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
const handleSearch = () => {
  currentPage.value = 1
  emit('search', {
    name: searchForm.value.name || undefined,
    categoryId: searchForm.value.categoryId || undefined,
    skip: (currentPage.value - 1) * pageSize.value,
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
  }).catch(() => {})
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
  currentPage.value = val
  handleSearch()
}
</script>

<style scoped>
.search-card {
  margin-bottom: 20px;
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
</style>
""",

    # ------------------------------------------------------------
    # 视图组件 - 库存列表页
    # ------------------------------------------------------------
    
    "src/views/InventoryList.vue": """<!--
库存列表页面
功能：展示所有商品，支持搜索、筛选、分页
-->
<template>
  <div class="inventory-list">
    <!-- 库存预警卡片 -->
    <InventoryAlert :categories="categoryStore.categories" />

    <!-- 库存表格组件 -->
    <InventoryTable
      :data="inventoryStore.inventoryList"
      :loading="inventoryStore.loading"
      :total="inventoryStore.total"
      :categories="categoryStore.categories"
      @search="handleSearch"
      @refresh="handleRefresh"
    />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useInventoryStore } from '@/stores/inventory'
import { useCategoryStore } from '@/stores/category'
import InventoryTable from '@/components/InventoryTable.vue'
import InventoryAlert from '@/components/InventoryAlert.vue'

// 状态管理
const inventoryStore = useInventoryStore()
const categoryStore = useCategoryStore()

/**
 * 处理搜索
 * @param {Object} params - 搜索参数
 */
const handleSearch = (params) => {
  inventoryStore.fetchInventoryList(params)
}

/**
 * 刷新列表
 */
const handleRefresh = () => {
  inventoryStore.fetchInventoryList()
}

// 初始化加载数据
onMounted(() => {
  inventoryStore.fetchInventoryList()
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.inventory-list {
  padding: 0;
}
</style>
""",

    # ------------------------------------------------------------
    # 视图组件 - 新增商品页
    # ------------------------------------------------------------
    
    "src/views/InventoryAdd.vue": """<!--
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
""",

    # ------------------------------------------------------------
    # 视图组件 - 商品详情页
    # ------------------------------------------------------------
    
    "src/views/InventoryDetail.vue": """<!--
商品详情页面
功能：查看商品详细信息
-->
<template>
  <div class="inventory-detail">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>
            <el-icon><InfoFilled /></el-icon>
            商品详情
          </span>
          <div>
            <el-button type="primary" @click="handleEdit">编辑</el-button>
            <el-button @click="router.back()">返回</el-button>
          </div>
        </div>
      </template>

      <div v-if="item" class="detail-content">
        <!-- 商品信息 -->
        <el-descriptions :column="2" border>
          <el-descriptions-item label="ID">{{ item.id }}</el-descriptions-item>
          <el-descriptions-item label="SKU">{{ item.sku }}</el-descriptions-item>
          <el-descriptions-item label="商品名称" :span="2">{{ item.name }}</el-descriptions-item>
          <el-descriptions-item label="当前库存">
            <el-tag :type="getStockStatus(item.quantity, item.safeStock).type">
              {{ item.quantity }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="安全库存">{{ item.safeStock }}</el-descriptions-item>
          <el-descriptions-item label="分类">{{ item.category?.name || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatDateTime(item.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ formatDateTime(item.updatedAt) }}</el-descriptions-item>
        </el-descriptions>

        <!-- 店铺ID信息 -->
        <div class="section">
          <h3>店铺ID</h3>
          <el-table :data="shopIdTableData" border stripe>
            <el-table-column prop="index" label="店铺索引" width="120">
              <template #default="{ row }">
                店铺 {{ row.index }}
              </template>
            </el-table-column>
            <el-table-column prop="id" label="店铺ID" />
          </el-table>
        </div>

        <!-- 商品图片 -->
        <div class="section" v-if="item.imageUrl">
          <h3>商品图片</h3>
          <el-image
            :src="item.imageUrl"
            fit="contain"
            class="detail-image"
            :preview-src-list="[item.imageUrl]"
          />
        </div>

        <!-- 操作按钮 -->
        <div class="action-buttons">
          <el-button type="warning" @click="handleAdjustStock">
            调整库存
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 库存调整弹窗 -->
    <StockAdjustDialog
      :visible="adjustDialogVisible"
      :inventory-id="item?.id"
      :current-quantity="item?.quantity"
      @update:visible="adjustDialogVisible = $event"
      @success="handleAdjustSuccess"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'
import { useCategoryStore } from '@/stores/category'
import { formatDateTime, getStockStatus } from '@/utils/format'
import StockAdjustDialog from '@/components/StockAdjustDialog.vue'

// 路由实例
const route = useRoute()
const router = useRouter()
const categoryStore = useCategoryStore()

// 商品ID
const id = route.params.id

// 状态
const loading = ref(false)
const item = ref(null)
const adjustDialogVisible = ref(false)

// 店铺ID表格数据
const shopIdTableData = computed(() => {
  if (!item.value?.shopIds || !item.value.shopIds.length) return []
  return item.value.shopIds.map((id, index) => ({
    index,
    id: id || '-'
  }))
})

/**
 * 获取商品详情
 */
const fetchDetail = async () => {
  loading.value = true
  try {
    const response = await inventoryApi.getById(id)
    item.value = response.data.data || response.data
  } catch (error) {
    console.error('获取商品详情失败', error)
    ElMessage.error('获取商品详情失败')
    router.back()
  } finally {
    loading.value = false
  }
}

/**
 * 编辑商品
 */
const handleEdit = () => {
  router.push(`/inventory/${id}/edit`)
}

/**
 * 调整库存
 */
const handleAdjustStock = () => {
  adjustDialogVisible.value = true
}

/**
 * 调整成功回调
 */
const handleAdjustSuccess = () => {
  fetchDetail()
}

// 初始化加载数据
onMounted(() => {
  fetchDetail()
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.inventory-detail {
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

.detail-content {
  padding: 20px 0;
}

.section {
  margin-top: 30px;
}

.section h3 {
  margin-bottom: 15px;
  font-size: 16px;
  font-weight: 600;
}

.detail-image {
  max-width: 300px;
  max-height: 300px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color);
}

.action-buttons {
  margin: 30px 0;
  display: flex;
  justify-content: flex-end;
}
</style>
""",

    # ------------------------------------------------------------
    # 视图组件 - 编辑商品页
    # ------------------------------------------------------------
    
    "src/views/InventoryEdit.vue": """<!--
编辑商品页面
功能：修改商品信息
-->
<template>
  <div class="inventory-edit">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <span>
            <el-icon><Edit /></el-icon>
            编辑商品
          </span>
          <el-button @click="router.back()">返回</el-button>
        </div>
      </template>

      <el-form
        v-if="item"
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        label-position="right"
        status-icon
      >
        <!-- SKU（只读） -->
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="SKU">
              <el-input v-model="item.sku" disabled />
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
            <el-form-item label="当前库存">
              <el-input-number
                v-model="item.quantity"
                disabled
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
            保存修改
          </el-button>
          <el-button @click="router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Edit, Plus, Minus } from '@element-plus/icons-vue'
import { inventoryApi } from '@/api/inventory'
import { useInventoryStore } from '@/stores/inventory'
import { useCategoryStore } from '@/stores/category'
import ImageUpload from '@/components/ImageUpload.vue'

// 路由实例
const route = useRoute()
const router = useRouter()
// 状态管理
const inventoryStore = useInventoryStore()
const categoryStore = useCategoryStore()

// 商品ID
const id = route.params.id

// 状态
const loading = ref(false)
const submitting = ref(false)
const item = ref(null)
const formRef = ref()

// 表单数据
const form = reactive({
  name: '',
  safeStock: 0,
  categoryId: null,
  shopIds: [],
  imageUrl: ''
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入商品名称', trigger: 'blur' }
  ],
  safeStock: [
    { required: true, message: '请输入安全库存', trigger: 'blur' },
    { type: 'number', min: 0, message: '安全库存不能小于0', trigger: 'blur' }
  ]
}

/**
 * 获取商品详情
 */
const fetchDetail = async () => {
  loading.value = true
  try {
    const response = await inventoryApi.getById(id)
    item.value = response.data.data || response.data
    
    // 初始化表单
    form.name = item.value.name
    form.safeStock = item.value.safeStock
    form.categoryId = item.value.categoryId
    form.shopIds = item.value.shopIds || []
    form.imageUrl = item.value.imageUrl || ''
  } catch (error) {
    console.error('获取商品详情失败', error)
    ElMessage.error('获取商品详情失败')
    router.back()
  } finally {
    loading.value = false
  }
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
          name: form.name,
          safeStock: form.safeStock,
          categoryId: form.categoryId || null,
          shopIds: form.shopIds.filter(id => id.trim() !== ''),
          imageUrl: form.imageUrl
        }
        await inventoryStore.updateInventory(id, submitData)
        ElMessage.success('商品更新成功')
        router.push(`/inventory/${id}`)
      } catch (error) {
        console.error('更新失败', error)
        ElMessage.error('更新失败：' + (error.response?.data?.message || error.message))
      } finally {
        submitting.value = false
      }
    }
  })
}

// 初始化加载数据
onMounted(() => {
  fetchDetail()
  categoryStore.fetchCategories()
})
</script>

<style scoped>
.inventory-edit {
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
""",

    # ------------------------------------------------------------
    # 视图组件 - 分类管理页
    # ------------------------------------------------------------
    
    "src/views/CategoryList.vue": """<!--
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
""",

    # ------------------------------------------------------------
    # 视图组件 - 库存预警组件
    # ------------------------------------------------------------
    
    "src/components/InventoryAlert.vue": """<!--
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
      <el-table-column prop="sku" label="SKU" width="120" />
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
""",
}


def create_directory(path):
    """创建目录函数
    Args:
        path: 要创建的目录路径
    """
    if not os.path.exists(path):
        os.makedirs(path)
        print(f"创建目录: {path}")


def write_file(filepath, content):
    """写入文件函数
    Args:
        filepath: 文件路径（相对项目根目录）
        content: 文件内容
    """
    full_path = os.path.join(BASE_DIR, filepath)
    directory = os.path.dirname(full_path)

    # 确保目录存在
    create_directory(directory)

    # 写入文件（使用UTF-8编码）
    with open(full_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"写入文件: {filepath}")


def main():
    """主函数"""
    print("=" * 60)
    print("精简版库存管理系统 - 完整前端项目生成脚本")
    print("版本: 2.0.0 (包含所有视图组件)")
    print("=" * 60)

    # 检查项目目录是否已存在
    if os.path.exists(BASE_DIR):
        response = input(f"目录 {BASE_DIR} 已存在，是否覆盖？(y/n): ")
        if response.lower() != 'y':
            print("已取消")
            return
        shutil.rmtree(BASE_DIR)

    # 创建项目根目录
    os.makedirs(BASE_DIR)
    print(f"创建项目根目录: {BASE_DIR}")

    # 创建必要的子目录
    subdirs = [
        'src/api',
        'src/router',
        'src/stores',
        'src/views',
        'src/components',
        'src/utils',
        'src/assets',
        'public'
    ]
    for subdir in subdirs:
        create_directory(os.path.join(BASE_DIR, subdir))

    # 写入所有文件
    print("\n开始生成代码文件...")
    print("-" * 40)
    
    file_count = 0
    for filepath, content in files.items():
        write_file(filepath, content)
        file_count += 1

    # 创建默认图片占位文件
    default_image_path = os.path.join(BASE_DIR, 'public', 'default-product.png')
    with open(default_image_path, 'wb') as f:
        # 创建一个空的PNG文件（实际使用时用户可以替换）
        f.write(b'')
    print(f"创建文件: public/default-product.png (请替换为实际图片)")

    print("-" * 40)
    print(f"✅ 代码生成完成！共生成 {file_count} 个文件")
    print("=" * 60)
    
    # 显示后续步骤
    print("\n📋 后续步骤:")
    print("-" * 30)
    print("1. 进入项目目录:")
    print(f"   cd {BASE_DIR}")
    print("2. 安装依赖:")
    print("   npm install")
    print("3. 启动开发服务器:")
    print("   npm run dev")
    print("\n🌐 访问地址:")
    print("   http://localhost:5173")
    print("\n📁 项目结构:")
    print(f"   {BASE_DIR}/")
    print("   ├── src/")
    print("   │   ├── api/        # API接口")
    print("   │   ├── router/      # 路由配置")
    print("   │   ├── stores/      # 状态管理")
    print("   │   ├── views/       # 页面组件")
    print("   │   │   ├── InventoryList.vue")
    print("   │   │   ├── InventoryAdd.vue")
    print("   │   │   ├── InventoryDetail.vue")
    print("   │   │   ├── InventoryEdit.vue")
    print("   │   │   └── CategoryList.vue")
    print("   │   ├── components/  # 公共组件")
    print("   │   ├── utils/       # 工具函数")
    print("   │   └── App.vue      # 根组件")
    print("   ├── public/          # 静态资源")
    print("   └── package.json     # 项目配置")
    print("=" * 60)


if __name__ == "__main__":
    main()