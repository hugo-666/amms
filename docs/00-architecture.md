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
security/     SecurityConfig（放行清单、无状态会话、BCrypt）
modules/      当前骨架仅含 sys/controller/HealthController（/api/v1/health）；规划模块：
  sys/        系统管理（用户、角色、部门、菜单、字典、参数、日志）
  auth/       登录、刷新令牌、当前用户
  <biz>/      业务领域模块，按实际需求逐个新增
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
- 认证：`GET /api/v1/auth/captcha` 返回 `{ captchaId, bg, slider, y }`；`POST /api/v1/auth/login` 入参 `{ tenant, username, password, captchaId, captchaToken }`，其中 `captchaToken` 为拖动轨迹 JSON（`{"track":[{"x":0,"t":0},...]}`），由后端按 `captchaId` 一次性校验。登录后返回访问令牌，前端在请求头携带 `Authorization: Bearer <token>`；令牌失效返回 HTTP 401，前端触发刷新并重试一次，失败后清空令牌并回到登录页（带 `redirect`）。无权限返回 403，前端跳 `/403`。

### 鉴权选型

当前骨架采用 **Spring Security 6 + JWT（无状态）**，与 `optimization-and-backend-plan.md` 的方案一致。
若后续改为 Sa-Token，只替换 `security/` 包与 `pom.xml` 中的依赖，`ApiResponse`、错误码与接口路径保持不变。

## 3. 数据库与迁移

- Flyway 脚本位置：`backend/src/main/resources/db/migration`，命名 `V<序号>__<说明>.sql`，已执行脚本不可修改，只能追加新版本。
- 初始库名 `amms`，字符集 `utf8mb4`，排序规则 `utf8mb4_unicode_ci`。
- 业务表统一字段：`id`（主键）、`tenant_id`（租户）、`created_by`、`created_at`、`updated_by`、`updated_at`、`deleted`（逻辑删除）。
- `docs/` 下可放只读的表结构快照（`02-db-schema.sql`）与接口补充说明（`03-api-contract.md`），权威来源始终是 Flyway 脚本。

## 4. 前端结构（frontend/src/）

| 目录 | 职责 |
| --- | --- |
| `api/` | 按业务模块封装的后端接口函数（auth、users、menus、modules、notifications、workbench、files） |
| `types/` | `ApiEnvelope`、`PageResult` 与各模块请求/响应类型 |
| `utils/request.ts` | fetch 封装：基地址、鉴权头、401 单飞刷新重试、超时取消、错误类型 `ApiError` |
| `utils/redirect.ts` | 登录后回跳地址校验（只允许站内路径） |
| `config/` | 偏好设置模型（`preferences.ts`）与权限码目录（`permissions.ts`） |
| `stores/` | Pinia：preferences、user（会话/令牌）、permission（角色/权限码）、role、modules |
| `services/auth/` | 认证适配：默认 `api/auth`；仅 `DEV && VITE_AUTH_MODE=mock` 时懒加载本地占位登录 |
| `directives/` | `v-permission` / `v-role` 按钮级权限指令 |
| `locales/` | 三语静态包（en-US / zh-CN / zh-TW）与格式化工具 |
| `modules/` | 功能模块注册与门禁（不启用不加载） |
| `services/` | 本地/远程适配器（设置仓储、模块策略） |
| `composables/` | 组合式函数（如 `use-visible-menu`，按模块与权限过滤菜单） |
| `components/` | 全局通用组件 |
| `views/layout/` | 主布局（侧边栏、顶栏、标签栏、通知、偏好抽屉）及其工具函数 |
| `views/error/` | 403 无权访问页 |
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

## 6. CI 与部署

- `.github/workflows/ci.yml`：`frontend` job（i18n 检查、类型检查、lint、单测、构建）与 `backend` job（`mvn -B verify`），分别由 `frontend/**`、`backend/**` 改动触发。
- `deploy/docker-compose.yml` 启动 mysql、redis、backend、frontend 四个服务；`frontend` 对外暴露 80 端口，`backend` 仅在容器网络内可达。
- 根目录 `.dockerignore` 排除 `.git`、`node_modules`、`frontend/dist`、`backend/target`，保证镜像构建上下文干净且不会用宿主机依赖覆盖容器内依赖。
