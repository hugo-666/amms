import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

// 复用 vite 的插件（Components resolver/别名/scss 变量），确保测试环境与运行环境一致
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['src/**/*.spec.ts'],
      // jsdom + inline element-plus makes the first lazy route import slow on cold cache
      hookTimeout: 120_000,
      minWorkers: 1,
      maxWorkers: 2,
      server: { deps: { inline: ['element-plus'] } },
    },
  })
)
