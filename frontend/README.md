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
├── main.ts                 # 应用入口：Pinia/路由/指令注册、HTTP 会话接线、图标与样式
├── router/                 # 路由配置（嵌套布局 + 登录/权限守卫）、RouteMeta 类型扩展
├── stores/                 # Pinia：preferences、modules、role、user（会话）、permission（角色/权限码）
├── modules/                # 功能模块目录与门禁规则（不启用不加载）
├── config/
│   ├── preferences.ts      # 偏好模型（默认值/迁移/主题算法，纯逻辑）
│   └── permissions.ts      # 权限码目录（路由与菜单共用）
├── composables/            # 跨页面复用逻辑（可见菜单等）
├── directives/             # v-permission / v-role 指令
├── api/                    # 后端接口函数（auth/users/menus/modules/notifications/workbench/files）
├── types/                  # API DTO、统一响应与分页类型
├── utils/
│   ├── request.ts          # 统一 HTTP 客户端（baseURL/token/401 刷新/错误/traceId）
│   └── redirect.ts         # 登录后回跳地址校验（防开放重定向）
├── components/             # 通用业务组件（预留）
├── services/
│   ├── auth/               # 认证适配（真实 API + 本地开发 mock）
│   ├── settings/           # 个人设置仓储（本地适配器 + HTTP 适配器骨架）
│   └── modules/            # 模块策略服务（本地 + HTTP 适配器）
├── locales/                # 静态多语言包（en-US / zh-CN / zh-TW，按模块分 JSON）
├── icons/                  # 全局注册的 Lucide 图标表
├── styles/                 # 全局样式与设计令牌
└── views/
    ├── login/              # 登录页（滑块验证）
    ├── error/              # 403 无权访问页
    ├── layout/             # 主布局（侧边栏/顶栏/标签栏/命令搜索/通知）
    │   ├── header/         # 顶栏部件目录与绑定
    │   ├── utils/          # 菜单/标签/搜索/时间/通知工具与单测
    │   └── preferences/    # 偏好设置抽屉各页签
    ├── system/role/        # 角色管理（列表 + 权限分配弹窗 + 按钮级权限）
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

## 认证与权限

- **登录**：登录页拖动滑块完成前端交互验证后提交 `POST /auth/login`（`tenant/username/password`，后端不校验图形验证码）；成功后调 `GET /auth/me` 写入 `stores/user` 与 `stores/permission`。刷新令牌由后端通过 HttpOnly Cookie（`amms_refresh`）下发，前端不存刷新令牌；`/auth/refresh` 依赖同源请求携带 Cookie（开发期 `/api` 走 Vite 代理，生产走 Nginx 同源代理，不要把它改成跨域的绝对地址）。
- **路由守卫**（`src/router/index.ts`）：未登录跳 `/login?redirect=<原路径>`；已登录且权限未加载时先拉 `/auth/me`；`meta.permissions` / `meta.roles` 不满足跳 `/403`；已登录访问 `/login` 回首页。
- **菜单与按钮**：菜单节点的 `permissions` 与同路径路由的 `meta.permissions` 必须一致（有单测校验）；按钮级用 `v-permission="'system:user:add'"`（支持数组 any-of、`*` 与 `prefix:*`）或 `v-role`。
- **角色管理**：`/system/role` 页面 + `stores/role.ts` + `services/roles/`（生产走 `api/roles.ts` 对接 `/api/v1/system/roles`，开发期 `VITE_AUTH_MODE=mock` 走 `services/roles/mock-roles.ts`），支持列表、权限目录、创建、更新、删除；新建/编辑/删除按钮分别受 `system:role:create` / `system:role:update` / `system:role:delete` 控制，`system:role:list` 控制页面访问；内置角色（admin）与仍绑定用户的角色不可删除。布局里的角色部件只展示 `/auth/me` 返回的真实角色，不再提供本地角色切换。
- **401**：`request.ts` 收到 401 先调 `/auth/refresh`（并发单飞）并重试一次；失败派发 `amms:unauthorized`，`main.ts` 清会话并跳登录页。
- **本地开发占位登录与 mock 角色**：`.env.development` 默认 `VITE_AUTH_MODE=mock`，无后端也能用界面；mock 代码（`services/auth/mock-auth.ts`、`services/roles/mock-roles.ts`）只在 `DEV && VITE_AUTH_MODE === 'mock'` 时动态加载，生产构建不包含。mock 角色与后端种子一致（`admin` 内置全权限、`engineer` 2 项、`observer` 无权限），角色 CRUD 持久化在 `localStorage`（键 `amms-mock-roles`），三个账号的权限随各自绑定的 mock 角色实时读取。

| 账号 | 密码 | 角色 / 权限 |
|---|---|---|
| `admin` | `123456` | `admin`（内置），全部 16 个权限码（含 `system:role:create/update/delete`），mock 与真实后端一致 |
| `vben` | `vben123` | `engineer`，`system:account:list`、`system:role:list`（系统管理只看到账号、角色） |
| `observer` | `observer123` | `observer`，无权限（只有工作台、关于） |

联调真实后端：
1. 启动后端依赖（MySQL 8 + Redis，`backend/` 下 `mvn spring-boot:run -Dspring-boot.run.profiles=dev`，Flyway 自动建表并写入上述三个种子账号）。
2. 新建 `frontend/.env.development.local` 写入 `VITE_AUTH_MODE=api`（该文件已被 gitignore；保持 `VITE_API_BASE_URL` 默认 `/api/v1` 以便 Cookie 同源携带）。
3. `npm run dev`，登录页提交真实账号密码并由后端校验。

生产构建始终走真实 API。
