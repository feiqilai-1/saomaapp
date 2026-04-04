// Vite配置文件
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
  },
  build: {
    outDir: '../inventory-backend-slim/public',  // 直接输出到后端 public 目录
    emptyOutDir: true,  // 构建前清空目录
  }
})
