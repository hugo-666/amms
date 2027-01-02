# AMMS 开发约定（AI 与开发者必读）

本文件适用于 `amms-root` 整个仓库。修改代码前先读完对应端的约定；提交前执行「校验」一节的命令。

## 1. 仓库结构

```
amms-root/
├── AGENTS.md
├── README.md
├── docs/          # 架构、方案、接口说明、表结构快照
├── frontend/      # Vue 3 + Vite 6 + TypeScript + Element Plus + Pinia
├── backend/       # Java 21 + Spring Boot 3.3 + MyBatis-Plus + MySQL 8 + Redis
├── deploy/        # docker-compose.yml、backend.Dockerfile、frontend.Dockerfile、nginx.conf
└── .github/       # CI（frontend、backend 两个 job，按路径触发）
```

- 前端、后端、部署文件互不越界：前端代码只在 `frontend/`，Java 代码只在 `backend/`。
- 不要手动改 `frontend/src/components.d.ts`（由 unplugin-vue-components 生成）。

## 2. 前端约定（frontend/）

- 技术栈：Vue 3 `<script setup lang="ts">`、Pinia setup store、vue-router、Element Plus 显式按需引入（不安装 auto-import 插件，`ElMessage` 等 API 逐个 import）、Lucide 图标。
- 图标：只从 `lucide-vue-next` 显式导入实际使用的图标；模板组件 `<el-*>` 由 resolver 注入，但样式路径必须在 `vite.config.ts` 的 `optimizeDeps.include` 中补一行。
- 多语言：三语静态 JSON（`en-US` / `zh-CN` / `zh-TW`），键必须三语同步；新增键后跑 `npm run i18n:check`。不动态拼接 key。
- 命名：CSS 类、CSS 变量、localStorage 键统一 `amms-` 前缀（偏好持久化键为 `amms-preferences::<scope>`）。
- 偏好设置：修改 `Preferences` 结构或默认值时，同步修改 `frontend/src/config/preferences.ts` 的 `PREFERENCES_SCHEMA_VERSION`、`createDefaultPreferences()`、`parseSavedPreferences()` 的迁移逻辑，并更新测试与 `frontend/default-preferences.json`。
- 主题与暗色：颜色走 `--amms-*` 令牌与 `html.dark`，禁止在深色覆盖里堆 `!important`；切换主题时用 `html.amms-no-transition` 防止闪烁。
- 模块开关：新功能默认挂在 `frontend/src/modules/` 的门禁下（不启用不加载），路由组件异步加载。
- 接口调用：统一通过 `frontend/src/api/` 下的函数与 `frontend/src/utils/request.ts`，不在页面里直接写 `fetch`。
- 认证与权限：登录/刷新/当前用户统一走 `frontend/src/services/auth`（不直接调用 `authApi`）；`stores/user` 管会话（token + `/auth/me`），`stores/permission` 管 roles/permissions。新增受控页面必须同时在路由 `meta.permissions` 与 `menu-data.ts` 同路径节点 `permissions` 写权限码（取自 `frontend/src/config/permissions.ts` 的 `PERMISSIONS`，有单测校验两边一致）；按钮级用 `v-permission` / `v-role`。前端权限只是体验层，后端接口必须做同等校验。
- 本地 mock：仅允许 `import.meta.env.DEV && VITE_AUTH_MODE === 'mock'` 时加载 `services/auth/mock-auth.ts`、`services/roles/mock-roles.ts` 与 `services/page-config/mock-page-config.ts`，禁止把测试账号写进业务代码或生产包。
- 菜单与页面配置：导航菜单由后端 `GET /api/v1/system/menus` 下发（`stores/menu.ts` 缓存，`useVisibleMenuNodes()` 再按模块与权限过滤，加载失败回退 `MENU_NODES`）；菜单权限设置、页面草稿/发布/版本回滚、插件预设库仅 IT 运维（`it_ops`）可用，普通管理员（含 `admin`）不得触碰，前端隐藏只是体验层，后端必须 `@PreAuthorize` 强校验；业务页面按 `/p/:pageCode` 由 `PageRenderer.vue` 渲染 `PageLayout.items`，表格项只传 `TableDisplayRules` 给同一个 `TablePlugin` / `PluginRenderer`，预设选用采用 copy-on-use，不得生成第二套表格组件。
- 模块中心与来源隔离：业务模块由 IT 运维在 `/project/moduhub` 构建台定义（`biz_module` + `biz_module_component`），订阅启用为勾选子部件的事务装配，直接生成 `sys_menu` + `sys_page`（`source='module'`，`code` 唯一、无多实例），并为 `admin` / `it_ops` 授予子部件权限码；`/system/menu` 只维护 `source='manual'` 的非模块页面，模块来源菜单由订阅/退订管理，禁止手工改删；子部件默认 `layout_json` 必须与 `PageLayout`（`{ items: [{ key, rules }] }`）一致，订阅采用 copy-on-use，模板后续修改不覆盖已生成页面。
- 表格插件约定：`TablePlugin` 是唯一可复用的完整表格组件，所有功能均为 opt-in prop（默认 `false`）；表格插件内部不含搜索卡片，`useSearch` 仅控制蓝色搜索按钮是否显示并发出 `searchToggle` 事件，搜索卡片由页面中的 `search` 插件单独定义；`TableBuilder` 只生成表格展示规则 JSON（`TableDisplayRules`），页面管理将该规则传给同一个 `TablePlugin` / `<PluginRenderer plugin-key="table" />` 渲染，不得生成新的表格代码；所有插件卡片与组合器卡片均支持折叠。
- 页面插件：可复用页面布局组件统一放 `frontend/src/plugins/`（`components/` + `registry.ts` + `PluginRenderer.vue`）。新增插件必须在 `registry.ts` 注册元数据/默认 props/配置 schema；名称、描述、设置项标签均为 i18n key 并补齐三语 `plugin.json`；动态图标在 `src/icons/index.ts` 注册；样式只用 AMMS 设计令牌以适配深浅色。
- 布局：`src/views/layout/` 放主布局与部件，`src/config/` 放纯配置逻辑，`src/composables/` 放组合式函数，`src/views/layout/utils/` 放布局纯工具函数（附带单元测试）。

## 3. 后端约定（backend/）

- 基础包 `com.macauskylink.amms`；按业务领域分模块：`modules/<module>/{controller,service,service/impl,mapper,entity,dto}`。
- 分层：Controller 只做参数校验与响应包装；业务逻辑在 Service；Mapper 继承 MyBatis-Plus `BaseMapper` 并标注 `@Mapper`，复杂查询写 XML（`resources/mapper/`）或 Wrapper；禁止在 Controller 直接查库。
- 响应模型：`ApiResponse<T>` = `{ code, message, data, traceId }`，成功 `code = 0`；分页 `PageResult<T>` = `{ records, total, page, size }`；分页参数固定 `page`（从 1 开始）、`size`。异常统一走 `GlobalExceptionHandler`，业务异常抛 `BusinessException`。
- 鉴权：Spring Security 6 + JWT，无状态会话；`SecurityConfig.PUBLIC_PATHS` 只放行登录、刷新、登出、健康检查与 Swagger，新增公开接口必须登记，其余接口一律需要 `Authorization: Bearer <token>`。401/403 统一返回 `ApiResponse` JSON（`RestAuthenticationEntryPoint` / `RestAccessDeniedHandler`）；认证业务逻辑在 `modules/auth`，访问令牌由 `security/JwtService` 签发，刷新令牌只放 HttpOnly Cookie（`amms_refresh`，Redis 存储 `amms:auth:refresh:<token>`，刷新时旋转）。方法级权限用 `@EnableMethodSecurity` + `@PreAuthorize("hasAuthority('...')")`；`JwtAuthenticationFilter` 每请求按库实时加载 `ROLE_<角色码>` 与权限码，角色权限变更立即生效。角色管理接口在 `modules/sys`（`RoleController`，`/api/v1/system/roles`），权限码 `system:role:list/create/update/delete`。令牌、密码等敏感信息只放环境变量或 `application-*.yml` 的 `${ENV_VAR}` 占位，不写死明文。
- 数据库：表结构只通过 Flyway 迁移脚本变更（`src/main/resources/db/migration/V<版本>__<说明>.sql`），已执行的脚本不得修改；实体使用逻辑删除字段 `deleted`；时间统一 UTC（`serverTimezone=UTC`、Jackson `time-zone: UTC`）。
- 多租户：业务表带 `tenant_id`，查询条件必须带租户过滤，不允许全表捞出后在内存里过滤。
- 平台管理（Platform Console，V11/V12）：初始化/平台运维菜单落在独立平台租户 `platform`（内置角色 `platform_admin`、账号 `platform`），与业务租户菜单物理隔离；平台接口 `/api/v1/platform/**` 要求 `platform:*` 权限码并在 Service 层校验调用方属于平台租户；租户初始化从基线租户复制内置 M/C/F 菜单、页面、模块目录、角色授权并创建租户管理员与总部公司，不得把平台菜单复制到业务租户。
- 租户许可与组织（V12）：集团及其分子公司共库，按 `tenant_id` 行级隔离 + `sys_company` / `sys_user.company_id` 区分公司；`sys_tenant.name_en/license_start/license_end` 维护中英文名与使用授权，`tenant_module_subscription.starts_on/ends_on` 维护模块授权有效期；租户到期拒绝登录/刷新（40005），模块到期在菜单树 SQL 过滤并拦截 `/api/v1/pages/{code}` 运行时页面（43013）；到期前 30 天平台列表标预警。
- MyBatis-Plus 使用 Wrapper 时用参数绑定的 `eq("col", value)` 等形式，禁止把用户输入拼进 `last()` / `apply()`。
- 入参用 Jakarta Validation 注解 + `@Valid`，响应使用 VO，不直接返回 Entity。
- 依赖版本由父 POM 管理，新增依赖先在 `pom.xml` 的 `<properties>` 里声明版本。

## 4. 部署（deploy/）

- `docker-compose.yml` 编排 mysql、redis、backend、frontend；镜像构建上下文是仓库根目录，Dockerfile 用仓库根相对路径 COPY。
- `nginx.conf` 负责 SPA 回退与 `/api/` 反向代理到 `backend:8080`；前端构建产物在容器内 `/usr/share/nginx/html`。
- 生产环境变量通过 `.env`（已 gitignore）或宿主机环境注入，提交前确认没有真实密码进入仓库。

## 5. 校验（提交前必须全部通过）

前端（在 `frontend/` 下）：

```bash
npm run i18n:check
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

后端（在 `backend/` 下，需先有 MySQL 8 与 Redis，例如 `docker compose -f deploy/docker-compose.yml up -d mysql redis`；CI 的 backend job 自动提供 service 容器）：

```bash
mvn -B verify   # 编译 + 单元测试（JwtServiceTest）+ 集成测试（AuthFlowIntegrationTest 认证全链路、RoleManagementIntegrationTest 角色 CRUD/权限/保护规则，共 17 项）
```

## 6. Git 约定

- 分支：`main` 保持可发布；功能用 `feat/<描述>`，修复用 `fix/<描述>`。
- 提交信息：`<type>(<scope>): <说明>`，type 取 `feat` / `fix` / `docs` / `refactor` / `chore` / `test`；scope 用 `frontend`、`backend`、`deploy`、`docs`。
- 不提交 `node_modules/`、`dist/`、`backend/target/`、`.env`、日志与本机 IDE 配置。
- 不在仓库内提交任何账号密码、令牌、证书私钥。
