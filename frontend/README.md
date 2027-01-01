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
├── plugins/                # 可复用页面布局插件：搜索/表格/流程/表单/树形图 + 注册表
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
    ├── project/moduhub/    # 模块中心：模块目录勾选子部件订阅 + IT 运维模块构建台
    ├── project/plughub/    # 插件枢纽：5 个页面插件的在线预览与配置项展示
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

## 页面插件（可复用页面布局）

`src/plugins/` 提供 6 个自成一体的卡片式插件，供后续「页面设置」按配置组合成页面布局：

| key | 组件 | 说明 |
|---|---|---|
| `search` | `SearchPlugin.vue` | 搜索表单卡片：字段可配置（input/select/date/daterange），重置/搜索，超出 `maxVisible` 可收起展开 |
| `table` | `TablePlugin.vue` | 唯一可复用的完整表格卡片（分段表头）：所有功能均为显式 prop 开关、默认全关（序号、多选、排序、列筛选、单元格编辑、导入、导出、清除筛选、刷新、全屏、列设置、固定列、边框、斑马纹、分段表头、分页、总数、每页条数）；表格内部不含搜索卡片，`useSearch` 仅控制是否显示蓝色圆形搜索按钮并发出 `searchToggle` 事件 |
| `tableBuilder` | `components/TableBuilder.vue` | 表格组合器：顶部勾选全部表格功能、逐列配置显隐/顺序/排序/筛选/编辑类型/固定侧，实时预览并生成可复制到「页面管理」的表格展示规则 JSON，支持从代码载入；页面复用同一个 `TablePlugin` 渲染，不生成新表格代码 |
| `treeTable` | `TreeTablePlugin.vue` | 树形表格卡片：层级展开/收起、标题图标与 new 徽标、类型/状态标签、行内「新增下级/修改/删除」、工具栏「新增菜单」与列设置 |
| `flow` | `FlowPlugin.vue` | 流程信息卡片（主页白卡风格）：同意/转办/详情、意见输入、收起、全屏 |
| `form` | `FormPlugin.vue` | 表单卡片：`fields` schema 自定义项目（input/textarea/password/number/select/radio/checkbox/switch/rate/date/daterange/time/treeselect/upload），`columns` 列数、`span` 跨度、校验、预设值填充 |
| `tree` | `TreePlugin.vue` | 树形图卡片：搜索过滤、单选高亮、可折叠侧栏 |

- 注册表 `src/plugins/registry.ts`：`listPlugins()` 返回每个插件的 `key / name(i18n) / description(i18n) / icon / category / span / version / defaultProps / settings(配置 schema) / component(懒加载)`；`getPlugin(key)`、`resolvePluginProps(key, props)`。
- 页面渲染：`<PluginRenderer plugin-key="table" :plugin-props="{...}" />`（默认 props 自动合并）或直接引入组件。
- 公共纯函数：`src/plugins/utils/table-utils.ts`（CSV 解析/序列化、导入解析、列筛选与排序）；`src/plugins/utils/table-builder.ts`（组合器状态、`buildTableRules` / `formatRulesCode` / `parseRulesCode` / `applyRulesToBuilder`）。
- 表格展示规则：表格组合器只输出一份 `TableDisplayRules` JSON（含功能开关、`columns`、`columnOrder`、`hiddenColumns`、`pageSize`），不含搜索卡片或新表格代码；页面管理保存这份规则后，直接传给同一个 `<TablePlugin v-bind="rules" :data="rows" />` 或 `<PluginRenderer plugin-key="table" :plugin-props="rules" />` 渲染。搜索卡片由页面中的 `search` 插件单独定义，`useSearch` 仅控制表格搜索按钮并发出 `searchToggle` 事件。
- 卡片折叠：所有插件卡片（`PluginCard`）与组合器卡片（`BuilderCard`）均支持点击标题右侧折叠按钮收起/展开。
- 在线预览：`/project/plughub`（插件枢纽，需 `market:plughub:list`，mock 下用 `admin` 登录），默认进入「表格组合器」（顶部功能勾选 → 列配置 → 实时预览 → 展示规则），也可切换浏览搜索、树形表格、流程、表单、树形图演示与配置项。
- 页面配置闭环（P0+P1，仅 `itops / itops123`）：导航菜单由后端 `GET /api/v1/system/menus` 下发（`stores/menu.ts` + `useVisibleMenuNodes()`）；`/system/menu` 维护菜单与权限码，新建业务菜单自动生成 `/p/<code>` 与 placeholder 页面；`/system/page` 选常用表格预设（copy-on-use）或复用 `TableBuilder` 调规则，保存草稿、发布、查看版本历史与回滚；`/p/:pageCode` 由 `PageRenderer.vue` 按已发布 `PageLayout.items` 渲染同一个 `TablePlugin`（P2 再接 `sys_data_query` 真实数据源）。
- 模块中心（V5，订阅启用）：`/project/moduhub` 中 IT 运维在「模块构建台」定义模块、子部件与默认 `PageLayout`（可用 `TableBuilder` 生成）并发布；在「模块目录」勾选子部件订阅启用，系统事务化生成 `sys_menu` + `sys_page`（`source='module'`，`code` 唯一无多实例）并授予子部件权限码，退订按来源回收；`/system/menu` 只显示 `source='manual'` 菜单，模块菜单不可手工改删；`admin` 可浏览目录但无构建与订阅权限（前端隐藏 + 后端 `@PreAuthorize`）。
- 所有插件只使用 AMMS 设计令牌（`--amms-pref-panel`、`--amms-border`、`--amms-wb-divider`、`--amms-primary` 等），自动适配深浅色。文案在 `src/locales/*/plugin.json`（`plugin.*`）。

## 认证与权限

- **登录**：登录页拖动滑块完成前端交互验证后提交 `POST /auth/login`（`tenant/username/password`，后端不校验图形验证码）；成功后调 `GET /auth/me` 写入 `stores/user` 与 `stores/permission`。刷新令牌由后端通过 HttpOnly Cookie（`amms_refresh`）下发，前端不存刷新令牌；`/auth/refresh` 依赖同源请求携带 Cookie（开发期 `/api` 走 Vite 代理，生产走 Nginx 同源代理，不要把它改成跨域的绝对地址）。
- **路由守卫**（`src/router/index.ts`）：未登录跳 `/login?redirect=<原路径>`；已登录且权限未加载时先拉 `/auth/me`；`meta.permissions` / `meta.roles` 不满足跳 `/403`；已登录访问 `/login` 回首页。
- **菜单与按钮**：菜单节点的 `permissions` 与同路径路由的 `meta.permissions` 必须一致（有单测校验）；按钮级用 `v-permission="'system:user:add'"`（支持数组 any-of、`*` 与 `prefix:*`）或 `v-role`。
- **角色管理**：`/system/role` 页面 + `stores/role.ts` + `services/roles/`（生产走 `api/roles.ts` 对接 `/api/v1/system/roles`，开发期 `VITE_AUTH_MODE=mock` 走 `services/roles/mock-roles.ts`），支持列表、权限目录、创建、更新、删除；新建/编辑/删除按钮分别受 `system:role:create` / `system:role:update` / `system:role:delete` 控制，`system:role:list` 控制页面访问；内置角色（admin）与仍绑定用户的角色不可删除。布局里的角色部件只展示 `/auth/me` 返回的真实角色，不再提供本地角色切换。
- **401**：`request.ts` 收到 401 先调 `/auth/refresh`（并发单飞）并重试一次；失败派发 `amms:unauthorized`，`main.ts` 清会话并跳登录页。
- **本地开发占位登录与 mock 角色**：`.env.development` 默认 `VITE_AUTH_MODE=mock`，无后端也能用界面；mock 代码（`services/auth/mock-auth.ts`、`services/roles/mock-roles.ts`、`services/page-config/mock-page-config.ts`）只在 `DEV && VITE_AUTH_MODE === 'mock'` 时动态加载，生产构建不包含。mock 权限目录与后端一致（29 项；`admin` 内置 16 项、`engineer` 2 项、`observer` 无权限、`it_ops` 独占页面设计与模块构建/订阅权限；订阅时自动给 `admin` / `it_ops` 授予子部件权限码），角色 CRUD 持久化在 `localStorage`（键 `amms-mock-roles`），账号权限随绑定的 mock 角色实时读取。

| 账号 | 密码 | 角色 / 权限 |
|---|---|---|
| `admin` | `123456` | `admin`（内置），全部 16 个权限码（含 `system:role:create/update/delete`），mock 与真实后端一致 |
| `vben` | `vben123` | `engineer`，`system:user:list`、`system:role:list`（系统管理只看到用户、角色） |
| `observer` | `observer123` | `observer`，无权限（只有工作台、关于） |
| `itops` | `itops123` | `it_ops`（内置），菜单与权限设置、页面设计与发布、预设库、数据源、模块构建台与订阅启用；普通管理员不可触碰页面设置 |

联调真实后端：
1. 启动后端依赖（MySQL 8 + Redis，`backend/` 下 `mvn spring-boot:run -Dspring-boot.run.profiles=dev`，Flyway 自动建表并写入上述四个种子账号）。
2. 新建 `frontend/.env.development.local` 写入 `VITE_AUTH_MODE=api`（该文件已被 gitignore；保持 `VITE_API_BASE_URL` 默认 `/api/v1` 以便 Cookie 同源携带）。
3. `npm run dev`，登录页提交真实账号密码并由后端校验。

生产构建始终走真实 API。
