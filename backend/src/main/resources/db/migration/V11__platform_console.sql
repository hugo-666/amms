-- V11 平台管理（Platform Console）与租户管理分层：
-- 1) 初始化/平台运维菜单从租户业务菜单中分离，落在独立的平台租户 'platform' 下；
-- 2) 平台控制面菜单：工作台 + 平台管理（M）→ 租户管理 / 租户初始化（C）+ 按钮（F）；
-- 3) 内置平台角色 platform_admin 与平台账号 platform，仅授予平台资源树；
-- 4) 业务租户（tenant_id=1）菜单与角色不变，租户管理员看不到平台控制面，
--    平台管理员也看不到租户侧菜单/角色/用户，沿用既有 tenant_id 隔离与 sys_role_menu 授权。

INSERT INTO sys_tenant (code, name, status, created_by)
VALUES ('platform', 'AMMS Platform', 1, 'system');
SET @platform_tenant_id = LAST_INSERT_ID();

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES (@platform_tenant_id, NULL, 'workbench', 'Workbench', 'workbench', 'LayoutDashboard', '/workbench', NULL, NULL, 'gzt workbench dashboard home', 1, 1, 1, 'C');

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES (@platform_tenant_id, NULL, 'platform', 'Platform Console', 'platform', 'Server', '', 'platformConsole', NULL, 'ptgl platform console', 2, 1, 1, 'M');
SET @platform_menu_id = LAST_INSERT_ID();

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES
    (@platform_tenant_id, @platform_menu_id, 'tenant', 'Tenants', 'tenant', 'Building2', '/platform/tenant', NULL, 'platform:tenant:list', 'zhgl tenant', 1, 1, 1, 'C'),
    (@platform_tenant_id, @platform_menu_id, 'provisioning', 'Tenant Initialization', 'provisioning', 'Rocket', '/platform/provisioning', NULL, 'platform:provisioning:manage', 'csh initialization onboarding', 2, 1, 1, 'C');

SET @tenant_menu_id = (SELECT id FROM sys_menu WHERE tenant_id = @platform_tenant_id AND code = 'tenant' AND deleted = 0);
SET @provisioning_menu_id = (SELECT id FROM sys_menu WHERE tenant_id = @platform_tenant_id AND code = 'provisioning' AND deleted = 0);

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES
    (@platform_tenant_id, @tenant_menu_id, 'btn-platform-tenant-create', 'Platform tenant create', NULL, NULL, '', NULL, 'platform:tenant:create', '', 1, 0, 1, 'F'),
    (@platform_tenant_id, @tenant_menu_id, 'btn-platform-tenant-update', 'Platform tenant update', NULL, NULL, '', NULL, 'platform:tenant:update', '', 2, 0, 1, 'F'),
    (@platform_tenant_id, @tenant_menu_id, 'btn-platform-tenant-delete', 'Platform tenant delete', NULL, NULL, '', NULL, 'platform:tenant:delete', '', 3, 0, 1, 'F'),
    (@platform_tenant_id, @provisioning_menu_id, 'btn-platform-provisioning-execute', 'Platform provisioning execute', NULL, NULL, '', NULL, 'platform:provisioning:execute', '', 1, 0, 1, 'F');

INSERT INTO sys_page (tenant_id, code, name, render_mode, version, status, published_version, permission, menu_id, builtin, created_by)
SELECT m.tenant_id, m.code, m.name, 'static', 1, 'published', 1, m.permission, m.id, 1, 'system'
FROM sys_menu m
WHERE m.tenant_id = @platform_tenant_id AND m.path <> '' AND m.deleted = 0;

UPDATE sys_menu m
JOIN sys_page p ON p.menu_id = m.id AND p.tenant_id = m.tenant_id AND p.code = m.code
SET m.page_id = p.id
WHERE m.tenant_id = @platform_tenant_id AND m.path <> '' AND m.deleted = 0;

INSERT INTO sys_role (tenant_id, code, name, builtin, created_by)
VALUES (@platform_tenant_id, 'platform_admin', 'Platform Administrator', 1, 'system');
SET @platform_role_id = LAST_INSERT_ID();

-- 平台账号 platform / platform123（BCrypt，生产部署必须改密）
INSERT INTO sys_user (tenant_id, username, password_hash, nickname, company, locale, timezone, status, created_by)
VALUES (@platform_tenant_id, 'platform', '$2a$10$Y6/MzVHUFbECL6T2fwqmfu/KVObBK1bAXn86Y8Zi8xCb7s6s6oYIO',
        'Platform Administrator', 'AMMS Platform', 'en-US', 'Asia/Macau', 1, 'system');
SET @platform_user_id = LAST_INSERT_ID();

INSERT INTO sys_user_role (user_id, role_id) VALUES (@platform_user_id, @platform_role_id);

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT @platform_role_id, m.id FROM sys_menu m WHERE m.tenant_id = @platform_tenant_id AND m.deleted = 0;
