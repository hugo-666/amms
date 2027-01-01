-- V8 权限管理：新增 system:permission:list 只读权限码，登记权限管理菜单与内置静态页面，
-- 授予 admin 与 it_ops 只读访问（IT 运维配置菜单/页面权限时需要对照权限码目录）。
-- 菜单/页面主键交给自增，避免与历史测试或用户自建菜单的 ID 冲突。

UPDATE sys_menu
SET sort = sort + 1
WHERE tenant_id = 1 AND parent_id = 2 AND sort >= 4 AND deleted = 0;

INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin)
VALUES (1, 2, 'permission', 'Permissions', 'permission', 'KeyRound', '/system/permission', NULL, 'system:permission:list', 'qxgl permission auth', 4, 1, 1);

INSERT INTO sys_page (tenant_id, code, name, render_mode, version, status, published_version, permission, menu_id, builtin, created_by)
SELECT 1, 'permission', 'Permissions', 'static', 1, 'published', 1, 'system:permission:list', id, 1, 'system'
FROM sys_menu
WHERE tenant_id = 1 AND code = 'permission' AND deleted = 0;

UPDATE sys_menu m
JOIN sys_page p ON p.menu_id = m.id AND p.tenant_id = m.tenant_id
SET m.page_id = p.id
WHERE m.tenant_id = 1 AND m.code = 'permission' AND p.code = 'permission' AND p.deleted = 0;

INSERT INTO sys_permission (id, code, name) VALUES
(36, 'system:permission:list', 'System permission list');

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT r.id, p.id
FROM sys_role r
JOIN sys_permission p ON p.code = 'system:permission:list'
WHERE r.code IN ('admin', 'it_ops') AND r.deleted = 0;
