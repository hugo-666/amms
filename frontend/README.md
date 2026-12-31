# AMMS Admin Frontend

基于 Vue 3 + Vite 6 + TypeScript + Element Plus + Pinia 的中后台管理系统前端。

> 本目录是单仓库 `amms-root` 的 `frontend/` 子工程，仓库结构、后端接口与环境变量说明见上级目录的 `README.md`、`AGENTS.md` 与 `docs/00-architecture.md`。

## 环境要求

- Node.js >= 22
- npm >= 10

## 快速开始

```bash
npm install      # 安装依赖
npm run dev      # 启动开发服务器（http://localhost:5173）
```

## 常用命令

| 命令 | 说明 |
|---|---|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 预览生产构建产物 |
| `npm run lint` | ESLint 静态检查 |
| `npm run lint:fix` | 自动修复可修复的 lint 问题 |
| `npm run typecheck` | 仅做 TypeScript / Vue 类型检查 |
| `npm run i18n:check` | 校验三语键一致性与模板中的 key 引用 |
| `npm test` | 启动 Vitest 测试（watch 模式） |
| `npx vitest run` | 一次性运行全部测试 |
| `npm run verify` | 依次执行 i18n 检查、类型检查、lint、单测、构建 |

## 目录结构

```
src/
├── main.ts                 # 应用入口，Pinia/路由注册，图标与命令式组件样式
├── router/                 # 路由配置（嵌套布局 + 守卫）
├── stores/                 # Pinia store（偏好设置/模块/角色/用户）及测试
├── modules/                # 功能模块目录与门禁规则（不启用不加载）
├── config/
│   └── preferences.ts      # 偏好模型（默认值/迁移/主题算法，纯逻辑）
├── composables/            # 跨页面复用逻辑（可见菜单等）
├── api/                    # 后端接口函数（auth/users/menus/modules/notifications/workbench/files）
├── types/                  # API DTO、统一响应与分页类型
├── utils/
│   └── request.ts          # 统一 HTTP 客户端（baseURL/token/401 刷新/错误/traceId）
├── components/             # 通用业务组件（预留）
├── services/
│   ├── settings/           # 个人设置仓储（本地适配器 + HTTP 适配器骨架）
│   └── modules/            # 模块策略服务（本地 + HTTP 适配器）
├── locales/                # 静态多语言包（en-US / zh-CN / zh-TW，按模块分 JSON）
├── icons/                  # 全局注册的 Lucide 图标表
├── styles/                 # 全局样式与设计令牌
└── views/
    ├── login/              # 登录页（滑块验证）
    ├── layout/             # 主布局（侧边栏/顶栏/标签栏/命令搜索/通知）
    │   ├── header/         # 顶栏部件目录与绑定
    │   ├── utils/          # 菜单/标签/搜索/时间/通知工具与单测
    │   └── preferences/    # 偏好设置抽屉各页签
    ├── workbench/          # 工作台（卡片组件）
    └── placeholder/        # 通用占位页
```

## 技术约定

- Element Plus 组件按需引入：由 `unplugin-vue-components` 配合 `ElementPlusResolver` 处理，禁止在 `main.ts` 全量注册 Element Plus。
- Vue / Router / Pinia / i18n API 一律显式 `import`，不使用自动导入。
- 图标：动态 `:is` 使用的图标需在 `src/icons/index.ts` 注册，仅注册实际用到的，避免全量打包。
- 命令式 API（如 `ElMessage`）需单独引入对应 CSS。
- 路径别名 `@` 指向 `src/`。
- HTTP 统一走 `@/utils/request`：后端响应 `{ code, message, data, traceId }`，`code = 0` 为成功；`VITE_API_BASE_URL` 默认 `/api/v1`。
- 默认偏好方案见本目录的 `default-preferences.json`。
