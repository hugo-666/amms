-- V3 角色管理：内置角色保护标记与角色管理操作权限码（create/update/delete）。
-- 现有角色查询权限为 system:role:list；新增操作权限默认仅授予内置 admin 角色。

ALTER TABLE sys_role
    ADD COLUMN builtin TINYINT NOT NULL DEFAULT 0 COMMENT '1 内置受保护角色（不可修改/删除）' AFTER name;

UPDATE sys_role SET builtin = 1 WHERE code = 'admin';

INSERT INTO sys_permission (id, code, name) VALUES
(14, 'system:role:create', 'System role create'),
(15, 'system:role:update', 'System role update'),
(16, 'system:role:delete', 'System role delete');

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT r.id, p.id
FROM sys_role r
JOIN sys_permission p ON p.code IN ('system:role:create', 'system:role:update', 'system:role:delete')
WHERE r.code = 'admin' AND r.deleted = 0;
