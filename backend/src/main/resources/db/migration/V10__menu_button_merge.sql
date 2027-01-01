-- V10 按钮级权限（RuoYi 式 M/C/F）：菜单与按钮合并进 sys_menu，作为唯一的权限资源树。
-- 1) sys_menu 增加 menu_type：M=目录、C=菜单、F=按钮；既有目录（有子节点）标记为 M；
-- 2) 原生在 sys_permission 里的 36 个权限码全部落位：已挂在菜单上的 14 个（list/update/design 等）
--    保持 C 行不动，其余 22 个动作码作为 F 按钮行插入宿主菜单之下；
--    maintenance / mro 等尚无宿主页面的码归入隐藏目录 reserved（visible=0，导航不显示）；
-- 3) 新建 sys_role_menu（角色-菜单/按钮），从 sys_role_permission 按 code -> menu 映射迁移存量授权；
-- 4) 删除 sys_permission 与 sys_role_permission，权限码唯一来源收敛为 sys_menu.permission。

ALTER TABLE sys_menu
    ADD COLUMN menu_type CHAR(1) NOT NULL DEFAULT 'C' COMMENT 'M 目录 | C 菜单 | F 按钮' AFTER module;

UPDATE sys_menu m
JOIN (SELECT DISTINCT parent_id AS pid FROM sys_menu WHERE parent_id IS NOT NULL AND deleted = 0) c
    ON m.id = c.pid
SET m.menu_type = 'M';

-- 预留目录：承载暂无宿主页面的权限码（maintenance / mro），对导航隐藏
INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
VALUES (1, NULL, 'reserved', 'Reserved Permissions', 'reserved', 'Archive', '', NULL, NULL, NULL, 99, 0, 1, 'M');

-- 按钮行：permission 码已挂在 C 行上的跳过，避免同一码出现两个资源节点
INSERT INTO sys_menu (tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin, menu_type)
SELECT 1, t.menu_id, t.btn_code, t.perm_name, NULL, NULL, '', NULL, t.perm_code, NULL, t.btn_sort, 0, 1, 'F'
FROM (
    SELECT p.id AS perm_id,
           p.code AS perm_code,
           p.name AS perm_name,
           CONCAT('btn-', REPLACE(p.code, ':', '-')) AS btn_code,
           m.id AS menu_id,
           ROW_NUMBER() OVER (PARTITION BY m.id ORDER BY p.id) AS btn_sort
    FROM sys_permission p
    JOIN sys_menu m
        ON m.tenant_id = 1 AND m.deleted = 0
        AND m.code = CASE
            WHEN p.code LIKE 'system:user:%' THEN 'user'
            WHEN p.code LIKE 'system:role:%' THEN 'role'
            WHEN p.code LIKE 'system:menu:%' THEN 'menu'
            WHEN p.code LIKE 'system:page:%' THEN 'page'
            WHEN p.code IN ('widget:preset:manage', 'system:data-query:manage') THEN 'page'
            WHEN p.code LIKE 'market:module:%' THEN 'moduhub'
            WHEN p.code LIKE 'system:department:%' THEN 'department'
            ELSE 'reserved'
        END
    WHERE NOT EXISTS (
        SELECT 1 FROM sys_menu pm
        WHERE pm.tenant_id = 1 AND pm.deleted = 0 AND pm.permission = p.code
    )
) t;

CREATE TABLE sys_role_menu (
    id BIGINT NOT NULL AUTO_INCREMENT,
    role_id BIGINT NOT NULL,
    menu_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_role_menu (role_id, menu_id),
    KEY idx_sys_role_menu_menu (menu_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色-菜单/按钮授权';

INSERT INTO sys_role_menu (role_id, menu_id)
SELECT DISTINCT rp.role_id, m.id
FROM sys_role_permission rp
JOIN sys_permission p ON p.id = rp.permission_id AND p.deleted = 0
JOIN sys_menu m ON m.tenant_id = 1 AND m.deleted = 0 AND m.permission = p.code;

DROP TABLE sys_role_permission;
DROP TABLE sys_permission;
