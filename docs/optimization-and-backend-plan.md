# AMMS Admin 前端代码审计与后端迁移方案

> 审计日期：2026-12-31　范围：`frontend/`（Vue 3 + Vite 6 + TS + Element Plus + Pinia，原 `D:/Web/WB`）
> 结论先行：**已清理 8 类死代码/残留**，工作台编辑态死代码已删除；后端建议用 **Spring Boot 3 + Spring Security(JWT) + MyBatis-Plus + MySQL 8 + Redis**，前端只改适配层，不动页面。

---

## 一、本次已完成的清理

| # | 类型 | 位置 | 清理内容 |
|---|---|---|---|
| 1 | 废弃导出 | `src/views/layout/preferences/preferences.ts` | 删除 `WIDGET_KEYS`、`isHeaderPlacement`、`limitTabs`（生产代码已被 `trimTabs` 取代） |
| 2 | 废弃导出 | `src/views/workbench/config-utils.ts` | 删除 `parseSavedWidgets`（卡片顺序已由 `cardOrders/cardModules` 接管） |
| 3 | 废弃导出 | `src/views/layout/tab-prefs.ts` | 删除重复的 `TABS_STORAGE_KEY` / `HISTORY_STORAGE_KEY`（键统一在 `services/settings/types.ts`） |
| 4 | 废弃键 | `src/services/settings/types.ts` | 删除未使用的 `SETTING_KEYS.version` |
| 5 | 冗余工具 | `src/stores/preferences.ts` | 删除 `BUILTIN_THEME_COLORS` / `builtinThemeColor`（与 `BUILTIN_THEMES` 重复） |
| 6 | 未用资源 | `src/icons/index.ts` | 移除未使用的 6 个图标：`ArrowRight`、`ChevronLeft`、`CircleCheck`、`CircleX`、`Mail`、`SquarePen` |
| 7 | 未用依赖 | `vite.config.ts`、`package.json`、`eslint.config.js` | 移除 `unplugin-auto-import` 及 `src/auto-imports.d.ts`（所有 API 均已显式 import）；移除 `optimizeDeps.include` 中未使用的 `loading/overlay/scrollbar/slider` 4 项 |
| 8 | 无用语言键 | `src/locales/{en-US,zh-CN,zh-TW}/*.json` | 删除 33 个无引用键（`common.empty`、`common.timeZones`、`layout.modes` 旧模式、`layout.contentModes`、`pref.sections.content/width/widgets/footer/copyright`、页脚/版权/ICP 相关 `pref.labels.*`、`widget.flow/warning/links` 等）；键数 319 → **286** |
| 9 | 失效样式 | `src/styles/preferences.scss`、`src/styles/index.scss` | 删除 `.pref-group`、`.el-input.pref-input`、`.pref-thumb .thumb-*`（旧缩略图，现由 LayoutTab 的 `.t-*` 承担）、`.pref-widget-handle/.pref-widget-name`、`.pref-animation-*`、`.layout-vertical` |
| 10 | 无用令牌 | `src/styles/variables.scss` | 删除 7 个无引用的 CSS 变量：`--amms-header-inset/chip`、`--amms-header-tag-bg/active-bg/card-active-bg`、`--amms-sidebar-sub-bg`、`--amms-radius-xs`（共 19 行定义） |
| 11 | 过期文档 | `README.md` | 目录结构（`views/dashboard` → 实际结构）与技术约定（去掉 auto-import）已同步 |

**验证**：`i18n:check` 253 键通过、`vue-tsc --noEmit` 通过、`eslint .` 通过、Vitest 244/244 通过、`vite build` 通过；预览实测工作台正常渲染。

---

## 二、待你确认后再删的项（功能级死代码）

| # | 位置 | 现状 | 建议 |
|---|---|---|---|
| 1 | `src/views/workbench/index.vue`、`config-utils.ts`、`workbench.json`、`common.business/personal`、`message.saved/invalidJson/rootMustBeObject/jsonParseFailed`、`--amms-wb-*` 编辑态变量 | `isEditMode` 只被赋值为 `false`，**永远没有入口置 true** | ✅ 已删除：编辑头、组件库、右侧设置面板、拖拽添加/缩放手柄、JSON 编辑器、`THEME_PRESETS`、`clampResize` 及全部专属语言键/样式/变量；保留卡片渲染、拖拽排序（`reorderKeys`）与已保存配置读取 |
| 2 | `src/locales/format.ts` | 定义 `formatDate/formatDateTime/formatNumber` 等，全项目无 import | 业务页面会用到日期/数字格式化：保留则从 `@/locales` 统一导出并补单测；否则删除 |
| 3 | `default-preferences.json`（根目录） | 仅作文档产物，代码不读取 | 移到 `docs/` 或 `src/config/`，根目录保持干净 |
| 4 | `src/views/layout/preferences/SegmentedControl.vue` 的 `multiple` 属性 | 目前无调用方使用多选模式 | 保留作为通用控件即可，不影响体积 |

---

## 三、目录结构优化建议（已落地）

当前问题：
- **领域逻辑寄生在视图目录**：`preferences.ts`（约 600 行，纯逻辑 + 默认值 + 迁移 + 配色算法）放在 `src/views/layout/preferences/`，而 store、路由、services 都在引用它。
- **布局工具与组件混排**：`src/views/layout/` 下 `.vue` 与 `menu-data.ts / search-utils.ts / tab-utils.ts / tab-prefs.ts / time-utils.ts / notification-utils.ts / use-visible-menu.ts` 平铺。
- **缺少业务开发基础设施**：没有 `api/`、`utils/request`、`types/`、`components/`。

建议目标结构（增量迁移，不必一次到位）：

```
src/
├── api/                     # 新增：按业务域拆分的接口函数（auth.ts、user.ts、system.ts、workbench.ts...）
├── utils/
│   └── request.ts           # 新增：fetch/axios 封装（baseURL、token、401 刷新、统一错误、traceId）
├── config/
│   └── preferences.ts       # 从 views/layout/preferences/ 迁出（默认值、类型、迁移、主题算法）
├── composables/             # useVisibleMenu.ts 等跨页面复用逻辑
├── components/              # 新增：通用业务组件（表格分页、字典标签、搜索表单...）
├── types/                   # 新增：API DTO / 枚举（可由 openapi-typescript 生成）
├── modules/                 # 保持：功能模块目录与门禁
├── services/                # 保持：settings / modules 适配层（本地 ↔ HTTP）
├── stores/                  # 保持：user / role / modules / preferences
├── locales/                 # 保持：静态三语包（format.ts 决定去留）
├── icons/                   # 保持：图标注册表
├── styles/                  # 保持：设计令牌 + 全局样式
├── router/                  # 保持
└── views/
    ├── layout/
    │   ├── components/      # SidebarPanel、TabBar、HeaderWidgets、NotificationPanel...
    │   ├── utils/           # menu-data、search-utils、tab-utils、tab-prefs、time-utils
    │   └── preferences/     # 仅保留 4 个页签组件 + 抽屉
    ├── login/  workbench/  placeholder/
    └── system/              # 新增：业务页面按菜单域分目录（user、role、dept、dict、log...）
```

其他建议：
- **图标注册**：`src/icons/index.ts` 手工维护，新增业务图标要改两处。建议业务页面直接 `import { X } from 'lucide-vue-next'`（按需 tree-shake），只有「字符串驱动的动态图标」（菜单、卡片注册表）才走全局注册表。
- **静态资源**：`public/ac-logo.png` 与 `src/assets/ac-logo.png` 是同一张图，favicon 必须走 `public/`，可保留双份但建议只维护 `public/` 一份，`src` 侧用 `new URL()` 引用或保留现状（体积 22KB，影响可忽略）。
- **测试**：`__tests__` 就近放置的做法保持；后续补 `src/api` 的 MSW 级测试即可。
- **构建产物**：`dist/` 已在 `.gitignore`，无需处理。

**已实施**：`preferences.ts` → `src/config/preferences.ts`；`menu-data / notification-utils / search-utils / tab-prefs / tab-utils / time-utils` → `src/views/layout/utils/`（测试随迁 `utils/__tests__/`）；`use-visible-menu.ts` → `src/composables/`；新增 `src/api/`（auth/users/menus/modules/notifications/workbench/files）、`src/utils/request.ts`、`src/types/`、`src/components/`；Vite 增加 `/api` → `http://localhost:8080` 代理。

---

## 四、后端化清单（哪些必须转移到 Spring Boot）

### 4.1 必须由后端控制（P0：开发业务页面前先做）

| 模块 | 当前前端实现 | 后端接口建议 | 说明 |
|---|---|---|---|
| 登录/登出 | `stores/user.ts` 本地白名单 `admin/123456`、`vben/vben123` | `POST /api/v1/auth/login`、`POST /api/v1/auth/logout`、`POST /api/v1/auth/refresh`、`GET /api/v1/auth/captcha` | 滑块验证改为后端下发 challenge + 校验轨迹/token；密码 BCrypt |
| 当前用户 | 仅 `username` | `GET /api/v1/auth/me` → `{id, username, nickname, tenantId, company, roles[], permissions[], locale, timezone}` | 前端登录后拉一次，存 `stores/user` |
| 角色 | ✅ `stores/role.ts` 已改为角色管理 CRUD store；当前用户角色来自 `/auth/me`（不再本地切换） | ✅ `GET/POST/PUT/DELETE /api/v1/system/roles`、`GET /api/v1/system/roles/permissions` | 角色 CRUD + `system:role:create/update/delete` 权限；内置 admin 与已绑定用户的角色受保护 |
| 权限码 | 无 | 随 `/auth/me` 下发 `permissions: string[]`（如 `system:user:list`） | 按钮级 `v-permission` + 路由守卫 |
| 菜单/路由 | `menu-data.ts` 前端静态树 | `GET /api/v1/menus` → 树形 `{key,title,i18nKey,icon,path,component,module,children}` | 前端保留「组件路径 → 动态 import」映射表；静态树降级为兜底 |
| 模块策略 | `HttpModulePolicyService`（已预留，`VITE_MODULES_API_BASE`） | `GET /api/v1/modules/policy` → `{modules:{key:{enabled,locked}}}` | **不要用 `?scope=user`**，用户身份从 token 取 |
| 个人设置 | `LocalSettingsRepository`（localStorage） | `GET /api/v1/users/me/settings`、`PUT /api/v1/users/me/settings`、`PATCH /api/v1/users/me/settings/{key}` | 现有 `HttpSettingsRepository` 契约可沿用，建议加单键 PATCH + `version` 乐观锁 |
| 通知中心 | `notification-utils.ts` 本地假数据 | `GET /api/v1/notifications?status=unread&page=&size=`、`POST /api/v1/notifications/{id}/read`、`POST /api/v1/notifications/read-all` | 未读数放 `badge` |
| 工作台数据 | 各 Widget 本地假数据 | `GET /api/v1/workbench/summary`（一次聚合待办/流程/预警/公告） | 减少首屏请求数；备忘录若需跨端再落库 |
| 系统管理业务 | ✅ 角色管理页 `/system/role` 已实现；其余为占位页 | 用户/菜单/部门/公司/字典/流程/定时任务/页面管理 标准 CRUD | 见 §5.4 表设计 |
| 日志 | 无 | 登录日志、操作日志由后端 AOP 记录；`GET /api/v1/system/logs/login`、`/operation` | 前端只做查询展示 |
| 文件上传 | 无 | `POST /api/v1/files`（头像、公司 Logo、附件） | 存 MinIO/OSS，返回 URL |

### 4.2 保留在前端本地的部分（不需要后端）

- 纯展示偏好：主题色/内置主题、深浅色、圆角、字号、布局模式、侧边栏宽度/折叠、面包屑样式、标签栏风格/图标/最大数量、工作台卡片顺序、界面语言。
  - 这些仍走 `amms-preferences`，**通过个人设置接口整体同步即可**，不必单独建表字段。
- 静态多语言包（`src/locales/*.json`）：继续前端打包，后端只返回当前用户 `locale` 偏好。
- 菜单图标名、搜索关键词（`keywords`）、组件映射表。
- 路由表结构本身（组件路径映射），后端只下发菜单数据。

---

## 五、Spring Boot 后端方案

### 5.1 技术栈（推荐）

| 层 | 选型 | 理由 |
|---|---|---|
| 运行时 | Java 21 + Spring Boot 3.3.x | 长期支持、虚拟线程可用 |
| 安全 | Spring Security 6 + JWT（`nimbus-jose-jwt` 或 `jjwt`） | 无状态、易水平扩展 |
| ORM | MyBatis-Plus 3.5.x | 国内生态成熟、分页/租户/数据权限插件齐全 |
| 数据库 | MySQL 8.0（utf8mb4） | 团队熟悉；时间统一 `datetime(3)` |
| 缓存 | Redis 7（Spring Data Redis + Lettuce） | 验证码、token 黑名单、字典/权限缓存 |
| 迁移 | Flyway | 版本化 DDL，与前端 `schemaVersion` 思路一致 |
| 文档 | springdoc-openapi + Knife4j | 在线调试 + 生成 OpenAPI |
| 映射 | MapStruct + Lombok | DTO/VO/Entity 转换 |
| 校验 | `spring-boot-starter-validation` | `@Valid` + 统一异常 |
| 监控 | Actuator + Micrometer Tracing | 健康检查、traceId 透传 |

### 5.2 统一约定（前后端契约）

- **基础路径**：`/api/v1/**`；Vite 开发代理 `/api` → `http://localhost:8080`。
- **统一响应**：`{ "code": 0, "message": "ok", "data": ..., "traceId": "..." }`；失败 `code` 非 0（业务码）+ 合适 HTTP 状态。
- **分页**：请求 `page`（从 1 开始）、`size`、`sort=field,asc`；响应 `{ "list": [], "total": 0, "page": 1, "size": 20 }`。
- **时间**：ISO-8601 带时区字符串（`2026-12-31T12:00:00+08:00`），Jackson 关闭时间戳输出；数据库存 UTC。
- **ID**：`Long` 雪花 ID，JSON 序列化为字符串（避免 JS 精度丢失）。
- **枚举**：字符串码值（`"light" | "dark" | "auto"`），与前端类型一致。
- **鉴权头**：`Authorization: Bearer <accessToken>`（推荐）；刷新 token 放 `HttpOnly; Secure; SameSite=Lax` Cookie。
- **错误码**：`401` 未登录/过期、`403` 无权限、`404`、`409` 业务冲突（如唯一键）、`422` 校验失败。
- **CORS**：开发期 Vite 代理同源可免 CORS；生产建议 Nginx 同源反代 `/api`；若分离域名则 `CorsConfigurationSource` 白名单 + `allowCredentials(true)`。

### 5.3 安全与权限

1. ✅ `SecurityFilterChain`（已实现）：仅放行 `/api/v1/auth/captcha|login|refresh|logout`、`/api/v1/health`、`/v3/api-docs/**`、`/swagger-ui/**`；其余认证，401/403 统一 `ApiResponse` JSON。
2. ✅ `JwtAuthenticationFilter`（已实现）：解析 Bearer token → `AuthPrincipal`（userId、username、tenantId、roles）→ `SecurityContext`，并按库实时加载权限码作为 authorities（`ROLE_<角色码>` + 权限码）；`/auth/me` 实时查库返回权限码。
3. ✅ 方法级权限（已启用 `@EnableMethodSecurity`）：角色管理接口用 `@PreAuthorize("hasAuthority('system:role:list|create|update|delete')")`；其余管理接口接入时沿用同一模式。
4. 多租户：所有业务表带 `tenant_id`，MyBatis-Plus `TenantLineInnerInterceptor` 自动拼接；登录时校验用户所属租户（对应登录页 `LOGIN_TENANTS`）。
5. 数据权限：`DataPermissionInterceptor` 按部门/本人过滤（如只读本部门日志）。
6. 密码：BCrypt；登录失败锁定（Redis 计数，5 次/15 分钟）。
7. 滑块验证：`GET /auth/captcha` 返回 `{captchaId, bgImage, sliderImage, y}`，`POST /auth/login` 带 `captchaId + 轨迹/时间` 校验，一次性消费（Redis TTL 2 分钟）。
8. 操作日志：`@OperLog(module="用户管理", action="新增")` + AOP 写 `sys_oper_log`；登录日志在认证成功/失败处写 `sys_login_log`。
9. 敏感信息：响应 DTO 不返回密码/盐；日志脱敏。

### 5.4 核心表（Flyway 初版）

```
sys_tenant(id, code, name, name_en, status, created_at)
sys_user(id, tenant_id, username, password, nickname, dept_id, email, phone, status, locale, timezone, created_at, updated_at)
sys_role(id, tenant_id, code, name, sort, status)
sys_user_role(user_id, role_id)
sys_menu(id, tenant_id, parent_id, key, title_key, icon, path, component, permission, type[M/C/F], sort, module, visible, status)
sys_role_menu(role_id, menu_id)
sys_dept(id, tenant_id, parent_id, name, sort, leader, status)
sys_dict_type(id, tenant_id, code, name, status)
sys_dict_data(id, type_id, label, value, sort, status, i18n_key)
sys_config(id, tenant_id, key, value, remark)
sys_user_setting(id, user_id, setting_key, value_json, version, updated_at, UNIQUE(user_id, setting_key))
sys_login_log(id, tenant_id, user_id, username, ip, user_agent, status, message, login_at)
sys_oper_log(id, tenant_id, user_id, module, action, method, uri, params, result, duration_ms, ip, created_at)
sys_job(id, tenant_id, name, cron, bean_name, params, status, last_run_at)
sys_notification(id, tenant_id, user_id, category, title_key, content, read_at, created_at)
wf_definition / wf_instance / wf_task(...)   -- 流程管理按需
wb_todo(id, tenant_id, user_id, title, status, due_at, created_at)  -- 工作台待办
```

### 5.5 首期接口清单（与前端现有契约对齐）

```
POST   /api/v1/auth/login             {tenant, username, password, captchaId, captchaToken}
POST   /api/v1/auth/logout
POST   /api/v1/auth/refresh
GET    /api/v1/auth/captcha           -> {captchaId, bg, slider, y}
GET    /api/v1/auth/me                -> {id, username, nickname, tenantId, company, roles[], permissions[], locale, timezone}
GET    /api/v1/users/me/roles
POST   /api/v1/users/me/active-role   {role}
GET    /api/v1/menus                  -> 树形菜单
GET    /api/v1/modules/policy         -> {modules:{key:{enabled,locked}}}
GET    /api/v1/users/me/settings      -> { "amms-preferences": "{...}", ... }
PUT    /api/v1/users/me/settings      <- 全量 map
PATCH  /api/v1/users/me/settings/{key} <- 单键（推荐，避免覆盖）
GET    /api/v1/notifications          ?status=unread|read&page&size
POST   /api/v1/notifications/{id}/read
POST   /api/v1/notifications/read-all
GET    /api/v1/workbench/summary      -> {todo:[], flows:[], warnings:[], notices:[]}
POST   /api/v1/files                  multipart
```

现有前端 `HttpSettingsRepository` 约定为 `GET/PUT {apiBase}/users/{scope}/settings`，建议把 `{scope}` 改为 `/me`（服务端从 token 取用户），避免越权访问他人设置；`HttpModulePolicyService` 同理去掉 `scope` 查询参数。

### 5.6 工程配置建议

- 包结构：`com.amms.admin.{config,security,common,auth,system,workbench,notification,file}`，按领域分包而非按层分包。
- 多环境：`application.yml` + `application-dev.yml` / `application-prod.yml`，敏感项走环境变量（DB 密码、JWT secret、Redis 密码）。
- JWT：`secret` ≥ 32 字节，access 30min、refresh 7d；刷新时轮换 refresh token。
- Redis key 规范：`amms:captcha:{id}`、`amms:token:blacklist:{jti}`、`amms:perm:{userId}`。
- 本地联调：`docker-compose.yml` 起 MySQL 8 + Redis 7；后端 `mvn spring-boot:run`，前端 `vite`（已配 `server.proxy`）。
- 生产：Nginx 托管前端 `dist/` + 反代 `/api` 到 8080，开启 gzip、静态资源长缓存、`index.html` 不缓存。

---

## 六、前端配合改造步骤（建议顺序）

1. ✅ **新增 `src/utils/request.ts`（已完成）**：`baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1'`，注入 token、401 自动 refresh（并发单飞）、统一 `ApiError`（含 code/status/traceId）、超时与取消；未使用 `ElMessage`，错误交由调用方统一提示，避免与页面交互冲突。
2. ✅ **新增 `src/api/` 与 `src/types/`（已完成）**：`auth.ts`、`users.ts`、`menus.ts`、`modules.ts`、`notifications.ts`、`workbench.ts`、`files.ts`，DTO 放 `src/types/*.ts`（后续可由 OpenAPI 生成替换）；`http` 客户端单测 11 项。
3. ✅ **替换 `stores/user.ts`（已完成）**：去掉硬编码 `DEMO_CREDENTIALS`；登录页接 `GET /auth/captcha` + `POST /auth/login`，成功后 `fetchCurrentUser()` 调 `/auth/me` 写入 `stores/user` 与 `stores/permission`；`configureHttp({ refreshToken })`、`amms:unauthorized` 监听与 `redirect` 回跳已完成。仅开发期保留 `VITE_AUTH_MODE=mock` 占位登录（`frontend/.env.development`，生产包不含 mock 代码）。
4. ✅ **升级 `stores/role.ts`（已完成）**：改为角色管理 store（列表 + 权限目录 + 增删改 + 权限标志），布局角色部件展示 `/auth/me` 返回的真实角色，移除本地角色切换。
5. ✅ **路由守卫（权限部分已完成）**：登录态校验、刷新时拉 `me`、`meta.permissions/roles` 校验、`/403` 页（`views/error/Forbidden.vue`）、`redirect` 回跳、菜单按权限过滤（`filterMenuNodes` 第三参数）、`v-permission`/`v-role` 指令已完成；`menus` 后端化、`modules.policy` 切换与 `settings.hydrate()` 仍待后端接口。
6. **`services/settings`**：默认启用 `HttpSettingsRepository`（或保持 `VITE_SETTINGS_API_BASE` 开关），`flush()` 改为防抖调用 `PATCH`；`hydrate()` 在进入布局前完成。
7. **`menu-data.ts`**：改为「后端菜单 + 前端组件映射表」；`findMenuTrail/findMenuIcon` 逻辑不变，仅数据来源切换。
8. **通知/工作台**：`notification-utils.ts` 改为调用 API；各 Widget 接 `workbench/summary`。
9. **业务页面**：按 `views/system/{user,role,menu,dept,company,dictionary,workflow,job,page,log}` 建立目录，每页 = 列表 + 搜索表单 + 弹窗表单，权限用 `v-permission`。
10. **清理项**：工作台编辑态死代码已删除（§二.1）。

---

## 七、检查项汇总

| 检查项 | 结果 |
|---|---|
| 写而不用代码 | 已删 6 处导出/常量 + 1 个插件依赖 + 6 个图标 + 4 个预构建项 + 工作台编辑态整条链路 |
| 历史改动残留 | 已删 33 个语言键、7 个 CSS 变量、5 组失效样式、`.layout-vertical`；`schemaVersion` 迁移链保持兼容 |
| 多余引用 | ESLint `no-unused-vars` 0 告警；`vue-tsc` 0 错误；无残留 `auto-imports.d.ts` |
| 目录结构 | 已落地（§三）：`preferences.ts` 迁 `src/config/`、layout 工具归拢 `utils/`、新增 `api/ utils/ types/ composables/ components/` |
| 后端迁移 | 必须后端化 12 类（§四），纯 UI 偏好保留本地；Spring Boot 方案见 §五，改造顺序见 §六 |
