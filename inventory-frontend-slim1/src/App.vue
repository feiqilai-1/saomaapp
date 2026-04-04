<!-- 应用根组件 -->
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
        <!-- 启用路由模式，点击菜单会自动跳转 -->
        <el-aside width="200px" class="aside">
          <el-menu :default-active="activeMenu" class="menu" router>
            <el-menu-item index="/">
              <el-icon>
                <HomeFilled />
              </el-icon>
              <span>首页</span>
            </el-menu-item>
            <el-menu-item index="/inventory">
              <el-icon>
                <Goods />
              </el-icon>
              <span>库存列表</span>
            </el-menu-item>
            <el-menu-item index="/inventory/add">
              <el-icon>
                <Plus />
              </el-icon>
              <span>新增商品</span>
            </el-menu-item>
            <el-menu-item index="/categories">
              <el-icon>
                <Collection />
              </el-icon>
              <span>分类管理</span>
            </el-menu-item>
            <el-menu-item index="/exceptions">
              <el-icon>
                <Warning />
              </el-icon>
              <span>异常处理</span>
            </el-menu-item>
            <el-menu-item index="/deduction-logs">
              <el-icon>
                <Document />
              </el-icon>
              <span>扣减日志</span>
            </el-menu-item>
            <el-menu-item index="/orders">
              <el-icon>
                <Document />
              </el-icon>
              <span>订单记录</span>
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
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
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
