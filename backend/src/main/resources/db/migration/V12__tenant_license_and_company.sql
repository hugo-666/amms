-- V12 租户许可授权与公司组织：
-- 1) sys_tenant 增加英文名与授权有效期（license_start / license_end），到期后拒绝登录与刷新；
-- 2) tenant_module_subscription 增加模块授权有效期（starts_on / ends_on），到期后隐藏模块菜单并阻止页面访问；
-- 3) 新增 sys_company（租户内总部/分子公司组织树），sys_user.company_id 关联所属公司；
-- 4) 数据隔离策略：集团及分子公司共库，按 tenant_id 行级隔离 + company_id 区分公司数据；
-- 5) 平台控制面扩展「模块授权」「公司组织」菜单与按钮权限码。

ALTER TABLE sys_tenant
    ADD COLUMN name_en VARCHAR(128) NULL COMMENT '英文名称',
    ADD COLUMN license_start DATE NULL COMMENT '使用授权开始日期',
    ADD COLUMN license_end DATE NULL COMMENT '使用授权到期日期，NULL 表示不限期';

UPDATE sys_tenant
SET name_en = 'Macau Skylink International Cargo Airlines',
    license_start = '2026-01-01',
    license_end = '2030-12-31'
WHERE code = 'macau-skylink' AND deleted = 0;

UPDATE sys_tenant
SET name_en = 'AMMS Platform Console',
    license_start = '2026-01-01',
    license_end = '2030-12-31'
WHERE code = 'platform' AND deleted = 0;

ALTER TABLE tenant_module_subscription
    ADD COLUMN starts_on DATE NULL COMMENT '模块授权开始日期',
    ADD COLUMN ends_on DATE NULL COMMENT '模块授权到期日期，NULL 表示不限期';

UPDATE tenant_module_subscription s
JOIN sys_tenant t ON t.id = s.tenant_id AND t.deleted = 0
SET s.starts_on = '2026-01-01', s.ends_on = '2030-12-31'
WHERE s.deleted = 0 AND t.code = 'macau-skylink';

CREATE TABLE sys_company (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    parent_id BIGINT NULL COMMENT '上级公司，NULL 为总部/顶层',
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL COMMENT '中文或主名称',
    name_en VARCHAR(128) NULL COMMENT '英文名称',
    company_type VARCHAR(16) NOT NULL DEFAULT 'branch' COMMENT 'headquarters|subsidiary|branch',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '1 启用 0 停用',
    sort INT NOT NULL DEFAULT 0,
    created_by VARCHAR(64) NULL,
    updated_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_company_tenant_code (tenant_id, code),
    KEY idx_sys_company_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='租户内总部与分子公司组织';

ALTER TABLE sys_user
    ADD COLUMN company_id BIGINT NULL COMMENT '所属公司 ID，指向 sys_company.id';

INSERT INTO sys_company (tenant_id, parent_id, code, name, name_en, company_type, status, sort, created_by)
SELECT t.id, NULL, t.code, t.name, t.name_en, 'headquarters', 1, 1, 'system'
FROM sys_tenant t
WHERE t.code = 'macau-skylink' AND t.deleted = 0;

UPDATE sys_user u
JOIN sys_company c ON c.tenant_id = u.tenant_id AND c.company_type = 'headquarters'
SET u.company_id = c.id
WHERE u.deleted = 0 AND c.deleted = 0;

-- 平台控制面新增 C 菜单与 F 按钮权限码
SET @platform_tenant_id = (SELECT id FROM sys_tenant WHERE code = 'platform' AND deleted = 0 LIMIT 1);
SET @platform_menu_id = (SELECT id FROM sys_menu WHERE tenant_id = @platform_tenant_id AND code = 'platform' AND deleted = 0 LIMIT 1);

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES
    (@platform_tenant_id, @platform_menu_id, 'license', 'Module Licenses', 'license', 'KeyRound', '/platform/license', NULL, 'platform:license:list', 'mkqy module license', 3, 1, 1, 'C'),
    (@platform_tenant_id, @platform_menu_id, 'company', 'Company Structure', 'company', 'Network', '/platform/company', NULL, 'platform:company:list', 'gszz company branch', 4, 1, 1, 'C');

SET @license_menu_id = (SELECT id FROM sys_menu WHERE tenant_id = @platform_tenant_id AND code = 'license' AND deleted = 0 LIMIT 1);
SET @company_menu_id = (SELECT id FROM sys_menu WHERE tenant_id = @platform_tenant_id AND code = 'company' AND deleted = 0 LIMIT 1);

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES
    (@platform_tenant_id, @license_menu_id, 'btn-platform-license-manage', 'Platform license manage', NULL, NULL, '', NULL, 'platform:license:manage', '', 1, 0, 1, 'F'),
    (@platform_tenant_id, @company_menu_id, 'btn-platform-company-create', 'Platform company create', NULL, NULL, '', NULL, 'platform:company:create', '', 1, 0, 1, 'F'),
    (@platform_tenant_id, @company_menu_id, 'btn-platform-company-update', 'Platform company update', NULL, NULL, '', NULL, 'platform:company:update', '', 2, 0, 1, 'F'),
    (@platform_tenant_id, @company_menu_id, 'btn-platform-company-delete', 'Platform company delete', NULL, NULL, '', NULL, 'platform:company:delete', '', 3, 0, 1, 'F');

INSERT INTO sys_page (tenant_id, code, name, render_mode, version, status, published_version, permission, menu_id, builtin, created_by)
SELECT m.tenant_id, m.code, m.name, 'static', 1, 'published', 1, m.permission, m.id, 1, 'system'
FROM sys_menu m
WHERE m.tenant_id = @platform_tenant_id AND m.path <> '' AND m.deleted = 0
  AND m.code IN ('license', 'company');

UPDATE sys_menu m
JOIN sys_page p ON p.menu_id = m.id AND p.tenant_id = m.tenant_id AND p.code = m.code
SET m.page_id = p.id
WHERE m.tenant_id = @platform_tenant_id AND m.code IN ('license', 'company') AND m.path <> '' AND m.deleted = 0;

SET @platform_role_id = (SELECT id FROM sys_role WHERE tenant_id = @platform_tenant_id AND code = 'platform_admin' AND deleted = 0 LIMIT 1);
INSERT INTO sys_role_menu (role_id, menu_id)
SELECT @platform_role_id, m.id
FROM sys_menu m
WHERE m.tenant_id = @platform_tenant_id AND m.code IN ('license', 'company',
    'btn-platform-license-manage', 'btn-platform-company-create',
    'btn-platform-company-update', 'btn-platform-company-delete')
  AND m.deleted = 0;
