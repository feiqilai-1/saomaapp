// Vue Router配置文件
import { createRouter, createWebHashHistory } from 'vue-router'
import Index from '../views/Index.vue'

// 路由配置
const routes = [
  {
    path: '/',
    name: 'home',
    component: Index,  // 首页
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
  },
  {
    path: '/exceptions',
    name: 'exceptions',
    component: () => import('@/views/ExceptionList.vue'),
    meta: { title: '异常处理' }
  },
  {
    path: '/deduction-logs',
    name: 'deduction-logs',
    component: () => import('@/views/DeductionLogs.vue'),
    meta: { title: '扣减日志' }
  },
  {
    path: '/orders',
    name: 'orders',
    component: () => import('@/views/OrderList.vue'),
    meta: { title: '订单记录' }
  },
]

// 创建路由实例
const router = createRouter({
  history: createWebHashHistory(),  // 使用HTML5历史模式
  routes
})

// 路由守卫：设置页面标题
router.beforeEach((to, from, next) => {
  document.title = `${to.meta.title} - ${import.meta.env.VITE_APP_TITLE || '库存管理系统'}`
  next()
})

export default router
