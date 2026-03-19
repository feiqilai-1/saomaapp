// 应用入口文件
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
