-- V7 部门管理：部门写权限码（新增/修改/删除），授予内置 admin 角色。
-- 列表读取沿用 system:department:list；部门管理页当前使用前端 mock 数据，
-- 权限码先入目录，为后续部门管理后端接口预留。

INSERT INTO sys_permission (id, code, name) VALUES
(33, 'system:department:create', 'System department create'),
(34, 'system:department:update', 'System department update'),
(35, 'system:department:delete', 'System department delete');

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 1, id FROM sys_permission
WHERE code IN ('system:department:create', 'system:department:update', 'system:department:delete');
