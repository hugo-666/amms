# AMMS

Macau Skylink 航空维修管理系统（AMMS）单仓库：前端 Vue 3 + Vite，后端 Java Spring Boot。

## 目录结构

```
amms-root/
├── AGENTS.md               # 开发与 AI 协作约定（改代码前必读）
├── docs/                   # 架构说明与方案文档
│   ├── 00-architecture.md  # 仓库结构、接口与鉴权约定
│   └── optimization-and-backend-plan.md
├── frontend/               # Vue 3 + Vite + TypeScript 前端（AMMS Admin）
├── backend/                # Java 21 + Spring Boot 3 后端
├── deploy/                 # Docker Compose、Dockerfile、Nginx 配置
└── .github/workflows/      # CI：前端与后端分开校验
```

## 快速开始

前端（Node 22+）：

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173 ，/api 代理到 http://localhost:8080
npm run i18n:check   # 三语键一致性检查
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

后端（JDK 21 + Maven 3.9+，需要本机或容器内有 MySQL 8 与 Redis）：

```bash
# 先启动依赖（或使用本机已安装的 MySQL 8 / Redis）
docker compose -f deploy/docker-compose.yml up -d mysql redis

cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev   # Flyway 自动建表 + 种子账号（admin/123456 等，生产必须改密）
mvn -B verify                                        # 单元测试 + 认证全链路集成测试（需要 MySQL/Redis）
```

前后端联调：按 `docs/00-architecture.md` 的「环境变量」把前端 `VITE_AUTH_MODE` 设为 `api`。

容器部署：

```bash
cd deploy
docker compose up -d --build
```

## 约定摘要

- 前端接口统一走 `frontend/src/utils/request.ts`，基地址 `/api/v1`，后端统一响应 `{ code, message, data, traceId }`。
- 数据库变更只通过 Flyway 迁移脚本（`backend/src/main/resources/db/migration`），不手改线上库。
- 页面插件（搜索、基础表格、树形表格、流程、表单、树形图）位于 `frontend/src/plugins/`，注册表与默认配置供页面设置复用，所有卡片均可折叠；在线预览 `/project/plughub`（插件枢纽，默认进入表格组合器，可勾选全部功能、列排序/筛选/编辑/固定，生成可复制到页面管理的表格展示规则 JSON，页面复用同一个 `TablePlugin` 渲染，不生成新的表格代码）。
- 页面配置（P0+P1）：Flyway `V4__page_schema.sql` 建立 `sys_menu` / `sys_page` / `widget_preset` / `sys_page_version` / `sys_data_query`，内置菜单与权限码全部入库并改由后端下发；IT 运维账号 `itops / itops123`（内置角色 `it_ops`）在 `/system/menu` 维护菜单与权限、在 `/system/page` 选常用预设/配置展示规则/保存草稿/发布/回滚，业务页面通过 `/p/:pageCode` 由 `PageRenderer.vue` 渲染已发布布局；普通管理员不可进入页面设置。
- 平台管理（V11/V12，Platform Console）：初始化/平台运维菜单与租户菜单分离，落在独立平台租户 `platform`（登录租户选「AMMS Platform Console」，内置账号 `platform / platform123`，生产必须改密），包含「租户管理」「租户初始化」「模块授权」「公司组织」；平台角色 `platform_admin` 仅持有 `platform:*` 权限，租户管理员看不到平台菜单，平台管理员也看不到租户侧菜单。租户初始化按基线复制 M/C/F 菜单、页面、模块目录与内置角色授权并创建租户管理员和总部公司。V12 增加租户中英文名、使用授权有效期（到期拒绝登录/刷新，提前 30 天预警）、模块购买清单与授权有效期（到期隐藏模块菜单并拦截页面）、总部/分子公司组织树；集团及分子公司共库，按 `tenant_id` + `company_id` 隔离。
- 模块中心（V5，订阅启用）：Flyway `V5__module_market.sql` 建立 `biz_module` / `biz_module_component` / `tenant_module_subscription` / `tenant_subscription_component` 并给 `sys_menu` / `sys_page` 加 `source('manual'|'module')`；IT 运维在 `/project/moduhub` 的「模块构建台」定义业务模块、子部件与默认 `PageLayout` 后发布，在「模块目录」勾选子部件订阅启用，系统事务化自动生成菜单、路由与已发布页面（copy-on-use），退订按来源回收；`/system/menu` 仅维护非模块页面，模块生成菜单不可手工改删；所有页面复用同一个 `TablePlugin`。
- 详细规范见根目录 `AGENTS.md` 与 `docs/00-architecture.md`。
