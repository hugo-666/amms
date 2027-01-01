import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // Element Plus components are auto-resolved on demand (no full registration).
    // Vue / Router / Pinia / i18n APIs are imported explicitly in every file.
    Components({
      resolvers: [ElementPlusResolver()],
      dts: 'src/components.d.ts',
    }),
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 让所有 scss 片段都能直接使用 variables.scss 中的设计令牌。
        // 注意：必须跳过 variables.scss 自身——否则 Vite 在单独编译
        // variables.scss（例如 HMR 时）会把 @use 注入到它自己身上，
        // 触发 Sass 的「Module loop: this module is already being loaded」。
        additionalData: (source: string, filename: string) => {
          const normalized = filename.replace(/\\/g, '/')
          if (normalized.endsWith('/styles/variables.scss')) return source
          return `@use "@/styles/variables.scss" as *;\n${source}`
        },
      },
    },
  },
  // 按需引入的元素组件由 resolver 在运行时注入，若不在启动时预构建，
  // dev 下首次访问各路由会逐个发现新依赖并触发页面 reload。
  // 这里按 src 中实际使用的组件一次性声明，消除开发时的重复刷新。
  // 新增 el-* 组件时，请同步在此追加对应的 style/css 路径。
  optimizeDeps: {
    include: [
      'element-plus/es',
      'vue-i18n',
      'element-plus/es/locale/lang/en',
      'element-plus/es/locale/lang/zh-cn',
      'element-plus/es/locale/lang/zh-tw',
      'element-plus/es/components/config-provider/style/css',
      'element-plus/es/components/base/style/css',
      'element-plus/es/components/avatar/style/css',
      'element-plus/es/components/badge/style/css',
      'element-plus/es/components/breadcrumb/style/css',
      'element-plus/es/components/breadcrumb-item/style/css',
      'element-plus/es/components/button/style/css',
      'element-plus/es/components/checkbox/style/css',
      'element-plus/es/components/checkbox-group/style/css',
      'element-plus/es/components/color-picker/style/css',
      'element-plus/es/components/date-picker/style/css',
      'element-plus/es/components/dialog/style/css',
      'element-plus/es/components/empty/style/css',
      'element-plus/es/components/drawer/style/css',
      'element-plus/es/components/dropdown/style/css',
      'element-plus/es/components/dropdown-item/style/css',
      'element-plus/es/components/dropdown-menu/style/css',
      'element-plus/es/components/form/style/css',
      'element-plus/es/components/form-item/style/css',
      'element-plus/es/components/icon/style/css',
      'element-plus/es/components/input/style/css',
      'element-plus/es/components/input-number/style/css',
      'element-plus/es/components/menu/style/css',
      'element-plus/es/components/menu-item/style/css',
      'element-plus/es/components/message/style/css',
      'element-plus/es/components/option/style/css',
      'element-plus/es/components/pagination/style/css',
      'element-plus/es/components/popconfirm/style/css',
      'element-plus/es/components/popover/style/css',
      'element-plus/es/components/radio/style/css',
      'element-plus/es/components/radio-button/style/css',
      'element-plus/es/components/radio-group/style/css',
      'element-plus/es/components/result/style/css',
      'element-plus/es/components/select/style/css',
      'element-plus/es/components/scrollbar/style/css',
      'element-plus/es/components/skeleton/style/css',
      'element-plus/es/components/sub-menu/style/css',
      'element-plus/es/components/rate/style/css',
      'element-plus/es/components/switch/style/css',
      'element-plus/es/components/table/style/css',
      'element-plus/es/components/table-column/style/css',
      'element-plus/es/components/tab-pane/style/css',
      'element-plus/es/components/tabs/style/css',
      'element-plus/es/components/tag/style/css',
      'element-plus/es/components/time-picker/style/css',
      'element-plus/es/components/tooltip/style/css',
      'element-plus/es/components/tree/style/css',
      'element-plus/es/components/tree-select/style/css',
      'element-plus/es/components/upload/style/css',
    ],
  },
  server: {
    port: 5173,
    // 开发启动直接打开登录页，避免残留 token 导致跳过登录进入主页
    open: '/login',
    // 本地联调：/api 代理到 Spring Boot 后端
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
