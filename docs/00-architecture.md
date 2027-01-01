# AMMS 架构说明

## 1. 总体结构

| 目录 | 内容 | 技术 |
| --- | --- | --- |
| `frontend/` | 管理端（AMMS Admin） | Vue 3 + Vite 6 + TypeScript + Element Plus + Pinia + vue-i18n |
| `backend/` | 业务接口服务 | Java 21 + Spring Boot 3.3 + Spring Security + MyBatis-Plus + MySQL 8 + Redis + Flyway |
| `deploy/` | 容器化部署 | Docker Compose + Nginx |
| `docs/` | 架构与方案文档 | Markdown |

开发期：前端 `http://localhost:5173`，`/api` 由 Vite 代理到 `http://localhost:8080`。
生产期：Nginx 托管前端静态文件，`/api/` 反向代理到 `backend:8080`，前后端同源，无需跨域。

## 2. 后端结构（backend/）

基础包：`com.macauskylink.amms`

```
common/
  api/        ApiResponse（code/message/data/traceId）、PageResult（records/total/page/size）
  exception/  BusinessException、GlobalExceptionHandler（统一错误体）
  web/        TraceIdFilter（X-Trace-Id 透传，写入 MDC 与响应头）
config/       WebConfig（CORS）、MybatisPlusConfig（分页插件；Mapper 接口标注 @Mapper 自动扫描）、OpenApiConfig
security/     SecurityConfig（放行清单、无状态会话、BCrypt）、JwtService（签发/校验访问令牌）、
              JwtAuthenticationFilter（解析 Bearer 令牌写入 SecurityContext）、
              RestAuthenticationEntryPoint / RestAccessDeniedHandler（401/403 统一 ApiResponse JSON）、
              AuthCookies（刷新令牌 HttpOnly Cookie）、SecurityProperties（amms.security.*）
modules/
  sys/        系统基础：HealthController（/api/v1/health）、RoleController（/api/v1/system/roles CRUD）、
              RoleService、SysErrorCodes；实体与 Mapper：SysTenant、SysUser、SysRole、SysPermission
  auth/       认证模块：AuthController（login/refresh/logout/me）、AuthService、
              RefreshTokenService（Redis 刷新令牌，旋转失效）
  <biz>/      业务领域模块，按实际需求逐个新增（用户/菜单/部门/字典/日志等管理接口）
```

每个业务模块内固定五层：`controller` / `service`（含 `impl`）/ `mapper` / `entity` / `dto`（`request` 与 `response` 子包）。Mapper XML 仅在复杂查询时添加到 `resources/mapper/`。

### 接口约定

- 基路径 `/api/v1`。
- 统一响应：

```json
{ "code": 0, "message": "ok", "data": {}, "traceId": "e5f1..." }
```

- `code = 0` 表示成功，非 0 为业务错误码；HTTP 状态码仍按语义返回（400/401/403/404/500）。
- 分页请求参数 `page`（从 1 开始）、`size`；分页响应 `{ records, total, page, size }`。
- 时间统一 UTC，JSON 使用 ISO-8601 字符串（如 `2026-12-31T05:00:00Z`）。
- 字段命名：请求与响应统一 camelCase，数据库统一 snake_case。
- 认证（已实现）：
  - `POST /api/v1/auth/login`（公开）入参 `{ tenant, username, password }`。成功返回 `{ token, expiresIn }`（`expiresIn` 秒），并通过 `Set-Cookie` 下发刷新令牌 `amms_refresh`（HttpOnly、SameSite=Lax、Path=/api/v1/auth、默认 7 天）。登录页的滑块验证仅为前端交互门槛，服务端不校验图形验证码。
  - `POST /api/v1/auth/refresh`（公开，凭 Cookie）→ 旋转刷新令牌（旧令牌立即作废）并返回新的 `{ token, expiresIn }` 与新 Cookie；无有效 Cookie 返回 HTTP 401 + `code: 40101`。
  - `POST /api/v1/auth/logout`（公开，凭 Cookie）→ 撤销刷新令牌并清 Cookie；本地 JWT 随前端清除。
  - `GET /api/v1/auth/me`（需认证）→ `{ id, username, nickname, tenantId, company, roles, permissions, locale, timezone }`，角色与权限码实时查库（`sys_user_role` / `sys_role_permission`），`tenantId` 为租户 code（`macau-skylink`）。
  - 访问令牌：`Authorization: Bearer <token>`（HS256 JWT，默认 30 分钟，载荷 sub=userId、username、tenantId、roles）。令牌无效/过期/未携带访问受保护接口时返回 HTTP 401 + `{"code":401,"message":"Unauthorized",...}` JSON；已认证无权限返回 403 + `{"code":403,"message":"Forbidden",...}`（`RestAccessDeniedHandler` 或方法级 `@PreAuthorize` 抛出的 `AccessDeniedException` 统一处理）。
  - 认证业务错误码（HTTP 400）：`40002` 用户名或密码错误、`40003` 账号停用、`40004` 租户不存在或停用；HTTP 401：`40101` 刷新令牌无效、`40102` 会话失效（用户/租户被停用或删除）。参数校验失败返回 HTTP 400 + `code: 400`。
  - 前端 `request.ts` 收到 401 先调 `/auth/refresh`（并发单飞，Cookie 同源自动携带，开发期走 Vite `/api` 代理、生产走 Nginx 同源代理），刷新成功重试一次，失败清空会话并回登录页（带 `redirect`）；`403` 页面由前端路由守卫按 `meta.permissions` 判定。
- 默认种子账号（Flyway `V2__auth.sql` + `V4__page_schema.sql` + `V5__module_market.sql`，与前端开发期 mock 一致，**生产部署后必须修改**）：`admin / 123456`（角色 `admin`，16 个权限码，无页面设计/模块订阅权，可只读浏览模块目录）、`vben / vben123`（`engineer`，`system:user:list`、`system:role:list`）、`observer / observer123`（`observer`，无权限）、`itops / itops123`（内置角色 `it_ops`，独占菜单维护、页面设计/发布、预设库、模块构建台与订阅启用权限）。
- 角色管理（已实现，`modules/sys` + `@EnableMethodSecurity` + `@PreAuthorize`）：
  - `GET /api/v1/system/roles`（`system:role:list`）→ `[{ id, code, name, builtin, userCount, permissionCodes }]`，按租户隔离。
  - `GET /api/v1/system/roles/permissions`（`system:role:list`）→ 权限码目录 `[{ id, code, name }]`。
  - `POST /api/v1/system/roles`（`system:role:create`）入参 `{ code, name, permissionCodes }`；`code` 需匹配 `^[a-z][a-z0-9_-]{1,31}$`；同码已存在返回 409 + `41002`，同码若为已删除角色则恢复复用避免唯一键冲突。
  - `PUT /api/v1/system/roles/{id}`（`system:role:update`）入参 `{ name, permissionCodes }`，角色码不可修改；`DELETE /api/v1/system/roles/{id}`（`system:role:delete`）。
  - 保护规则：内置角色（`admin`，`builtin = 1`）不可修改/删除（400 `41004`）；仍被用户绑定的角色不可删除（409 `41003`）；不存在 404 `41001`；未知权限码 400 `41005`。
  - 权限生效：`JwtAuthenticationFilter` 每请求按 `sys_user_role` / `sys_role_permission` 实时查库，把 `ROLE_<角色码>` 与权限码写入 `SecurityContext` authorities；角色权限变更对已签发令牌的下一次请求立即生效（无需重新登录）。
- 页面配置与菜单权限（已实现 P0+P1，`modules/page`）：
  - `GET /api/v1/system/menus` 按权限过滤下发可见菜单树；`GET /api/v1/system/menus/all`、`POST`、`PUT /{id}`、`DELETE /{id}` 由 `system:menu:list/create/update/delete` 控制（仅 `it_ops`）；新建手工菜单（`source='manual'`）自动生成 `/p/<code>` 路由与 `placeholder` 页面；`source='module'` 的菜单由模块订阅装配，拒绝手工改删（43011）。
  - 模块中心 `GET /api/v1/market/modules` 供目录浏览；构建台（`market:module:manage`）与订阅（`market:module:subscribe`）仅 `it_ops`；`POST /api/v1/market/subscriptions` 按勾选子部件事务生成 `sys_menu + sys_page` 并授予权限码，`DELETE /api/v1/market/subscriptions/{moduleId}` 退订回收。
  - `GET /api/v1/system/pages`、`GET /{id}`、`GET /{id}/versions`、`PUT /{id}/draft`（`system:page:design`）、`POST /{id}/publish`、`POST /{id}/rollback/{version}`（`system:page:publish`）：草稿与已发布布局分离，发布/回滚逐版留痕。
  - `GET /api/v1/widget/presets` 与 CRUD：常用插件预设库（`widget:preset:manage`），页面选用时 copy-on-use。
  - `GET /api/v1/pages/{code}`：按页面权限校验后只返回已发布布局，供 `/p/:pageCode` → `PageRenderer.vue` 渲染；`TableDisplayRules` 传给唯一的 `TablePlugin`，不生成第二套表格组件。

### 鉴权选型

采用 **Spring Security 6 + JWT（无状态）**：访问令牌 HS256 JWT（jjwt 0.12），刷新令牌为 Redis 存储的不透明随机串并放入 HttpOnly Cookie（每次刷新旋转）。与 `optimization-and-backend-plan.md` 的方案一致。
若后续改为 Sa-Token，只替换 `security/` 包与 `pom.xml` 中的依赖，`ApiResponse`、错误码与接口路径保持不变。

## 3. 数据库与迁移

- Flyway 脚本位置：`backend/src/main/resources/db/migration`，命名 `V<序号>__<说明>.sql`，已执行脚本不可修改，只能追加新版本。
- 初始库名 `amms`，字符集 `utf8mb4`，排序规则 `utf8mb4_unicode_ci`。
- 已有迁移：`V1__baseline.sql`（基线占位）、`V2__auth.sql`（`sys_tenant`、`sys_user`、`sys_role`、`sys_permission`、`sys_user_role`、`sys_role_permission` 及种子数据；`sys_permission` 为跨租户共享的权限码字典）、`V3__system_role.sql`（`sys_role.builtin` 内置角色标记 + `system:role:create/update/delete` 权限码，默认授予 admin）、`V4__page_schema.sql`（`system:account:list` 改为 `system:user:list`；新增 `it_ops` 角色与页面设计权限码；`sys_menu`、`sys_page`、`widget_preset`、`sys_page_version`、`sys_data_query` 及内置菜单/静态页面/表格预设种子）、`V5__module_market.sql`（模块中心四张表、菜单/页面 `source` 来源列、`market:module:manage/subscribe` 与示例模块/子部件种子）。
- 业务表统一字段：`id`（主键）、`tenant_id`（租户）、`created_by`、`created_at`、`updated_by`、`updated_at`、`deleted`（逻辑删除）。
- `docs/` 下可放只读的表结构快照（`02-db-schema.sql`）与接口补充说明（`03-api-contract.md`），权威来源始终是 Flyway 脚本。

## 4. 前端结构（frontend/src/）

| 目录 | 职责 |
| --- | --- |
| `api/` | 按业务模块封装的后端接口函数（auth、users、roles、menus、modules、notifications、workbench、files） |
| `types/` | `ApiEnvelope`、`PageResult` 与各模块请求/响应类型 |
| `utils/request.ts` | fetch 封装：基地址、鉴权头、401 单飞刷新重试、超时取消、错误类型 `ApiError` |
| `utils/redirect.ts` | 登录后回跳地址校验（只允许站内路径） |
| `config/` | 偏好设置模型（`preferences.ts`）与权限码目录（`permissions.ts`） |
| `stores/` | Pinia：preferences、user（会话/令牌）、permission（角色/权限码）、role（角色管理 CRUD + 当前用户角色）、menu（后端下发导航）、modules |
| `services/auth/` | 认证适配：默认 `api/auth`；仅 `DEV && VITE_AUTH_MODE=mock` 时懒加载本地占位登录 |
| `services/roles/` | 角色管理适配：默认 `api/roles`；仅 `DEV && VITE_AUTH_MODE=mock` 时懒加载 `mock-roles.ts`（4 个 mock 角色 + localStorage CRUD） |
| `services/page-config/` | 菜单/页面/预设适配：默认 `api/{menus,pages,presets}`；仅 `DEV && VITE_AUTH_MODE=mock` 时懒加载 `mock-page-config.ts` 并持久化到 `amms-mock-page-config` |
| `directives/` | `v-permission` / `v-role` 按钮级权限指令 |
| `locales/` | 三语静态包（en-US / zh-CN / zh-TW）与格式化工具 |
| `modules/` | 功能模块注册与门禁（不启用不加载） |
| `services/` | 本地/远程适配器（设置仓储、模块策略） |
| `composables/` | 组合式函数（如 `use-visible-menu`，按模块与权限过滤菜单） |
| `components/` | 全局通用组件 |
| `plugins/` | 可复用页面布局插件：`components/`（Search/Table/TableBuilder/BuilderCard/TreeTable/Flow/Form/Tree + PluginCard，所有卡片可折叠）、`utils/table-utils.ts`（CSV/JSON 导入导出、筛选排序）、`utils/table-builder.ts`（表格展示规则 `TableDisplayRules` 生成/解析）、`registry.ts`（元数据/默认 props/配置 schema）、`PluginRenderer.vue`；页面管理只需保存展示规则并传给同一个 `TablePlugin` 渲染 |
| `views/layout/` | 主布局（侧边栏、顶栏、标签栏、通知、偏好抽屉）及其工具函数 |
| `views/error/` | 403 无权访问页 |
| `views/system/role/` | 角色管理页（列表、权限分配弹窗、内置/绑定角色保护，按权限码显示操作按钮） |
| `views/system/menu/`、`views/system/page/` | IT 运维专属：菜单与权限设置、页面设置（预设选用/草稿/发布/版本回滚） |
| `views/dynamic-page/` + `plugins/PageRenderer.vue` | `/p/:pageCode` 动态页面容器，按已发布 `PageLayout.items` 渲染可复用插件 |
| `views/project/moduhub/` | 模块中心（`/project/moduhub`）：模块目录与子部件勾选订阅 + IT 运维模块构建台（可复用表格组合器生成子部件默认 `PageLayout`） |
| `views/project/plughub/` | 插件枢纽：5 个页面插件的在线预览与配置项展示（`/project/plughub`） |
| `views/<module>/` | 业务页面，按模块分目录 |

**前端鉴权流程**：登录成功存 token → `GET /auth/me` 写入 `stores/user` 与 `stores/permission` → 路由守卫校验 `meta.permissions` / `meta.roles`（不满足跳 `/403`）→ 菜单按节点 `permissions` 过滤（与路由保持一致，有单测校验）→ 按钮用 `v-permission` / `v-role`。刷新页面时守卫凭本地 token 重新拉 `/auth/me` 后再放行。

## 5. 环境变量

前端（在 `frontend/.env.local` 或部署时注入；不配置时使用默认值）：

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | 接口基地址 | `/api/v1` |
| `VITE_AUTH_MODE` | 认证适配器：`api` / `mock`（仅开发期）；`frontend/.env.development` 设为 `mock`，联调后端时用 `.env.development.local` 设为 `api` | `api` |

后端（环境变量优先于 yml）：

| 变量 | 说明 | 默认（dev / prod） |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | 运行环境 | `dev` / 由 compose 设为 `prod` |
| `DB_URL` | JDBC 地址 | `jdbc:mysql://localhost:3306/amms?...` / `jdbc:mysql://mysql:3306/amms?...` |
| `DB_USERNAME` / `DB_PASSWORD` | 数据库账号 | `root` / `amms`　→　`amms` / 空（compose 从 `MYSQL_USER`、`MYSQL_PASSWORD` 注入） |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | Redis | `localhost` / `6379` / 空　→　`redis` / `6379` / 空 |
| `JWT_SECRET` | JWT 签名密钥，至少 32 字节；prod 必须设置（未设置启动失败），compose 未设置会直接报错 | dev 占位默认值 / 无默认（必填） |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL` | 访问令牌 / 刷新令牌有效期 | `30m` / `7d` |
| `AUTH_COOKIE_SECURE` | 刷新令牌 Cookie 是否仅 HTTPS 发送；站点启用 HTTPS 后设为 `true` | `false` / `false` |

## 6. CI 与部署

- `.github/workflows/ci.yml`：`frontend` job（i18n 检查、类型检查、lint、单测、构建）与 `backend` job（`mvn -B verify`），分别由 `frontend/**`、`backend/**` 改动触发。
- `backend` job 启动 `mysql:8.0`（库 `amms`，账号 `amms/amms`）与 `redis:7-alpine` service 容器；`AuthFlowIntegrationTest` 在 `test` profile（`backend/src/test/resources/application-test.yml`）下用 Flyway 建表并跑通登录 → `/auth/me` → 刷新旋转 → 登出全链路与错误分支，`RoleManagementIntegrationTest` 覆盖角色 CRUD、401/403 拦截、内置/绑定角色保护与权限即时生效，另有 `JwtServiceTest` 纯单测（共 16 项）。本地跑 `mvn -B verify` 需先启动 MySQL 与 Redis（`docker compose -f deploy/docker-compose.yml up -d mysql redis`）。
- `deploy/docker-compose.yml` 启动 mysql、redis、backend、frontend 四个服务；`frontend` 对外暴露 80 端口，`backend` 仅在容器网络内可达。
- 根目录 `.dockerignore` 排除 `.git`、`node_modules`、`frontend/dist`、`backend/target`，保证镜像构建上下文干净且不会用宿主机依赖覆盖容器内依赖。
