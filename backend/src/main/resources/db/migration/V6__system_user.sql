-- V6 用户管理：部门树、用户档案字段（部门/性别/备注）与用户管理写权限码。
-- 列表读取沿用 system:user:list；新增/编辑/删除由 admin 持有（it_ops 保持只读）。

ALTER TABLE sys_user
    ADD COLUMN department_id BIGINT NULL COMMENT '所属部门 ID' AFTER nickname,
    ADD COLUMN gender VARCHAR(16) NULL COMMENT 'male|female|unknown' AFTER department_id,
    ADD COLUMN remark VARCHAR(255) NULL COMMENT '备注' AFTER gender;

CREATE TABLE sys_department (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    parent_id BIGINT NULL COMMENT '父部门 ID；NULL 为根部门',
    name VARCHAR(128) NOT NULL,
    sort INT NOT NULL DEFAULT 0,
    status TINYINT NOT NULL DEFAULT 1 COMMENT '1 启用 0 停用',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_sys_department_tenant (tenant_id),
    KEY idx_sys_department_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='部门（用户管理左侧部门树）';

INSERT INTO sys_department (id, tenant_id, parent_id, name, sort) VALUES
(1, 1, NULL, 'General Management', 1),
(2, 1, NULL, 'Maintenance & Engineering', 2),
(6, 1, 2, 'Production Planning & Control', 1),
(7, 1, 2, 'Line Maintenance', 2),
(8, 1, 2, 'Heavy Maintenance', 3),
(9, 1, 2, 'Quality Assurance', 4),
(3, 1, NULL, 'Operations Control', 3),
(10, 1, 3, 'Dispatch', 1),
(11, 1, 3, 'Ground Operations', 2),
(4, 1, NULL, 'Information Technology', 4),
(12, 1, 4, 'IT Operations', 1),
(13, 1, 4, 'Application Development', 2),
(5, 1, NULL, 'Safety & Compliance', 5),
(14, 1, 5, 'Safety Audit', 1),
(15, 1, 5, 'Compliance Monitoring', 2);

UPDATE sys_user SET department_id = 1, gender = 'male', remark = 'Default administrator' WHERE id = 1 AND tenant_id = 1;
UPDATE sys_user SET department_id = 6, gender = 'male', remark = 'Example engineer account' WHERE id = 2 AND tenant_id = 1;
UPDATE sys_user SET department_id = 9, gender = 'female', remark = 'Read-only observer account' WHERE id = 3 AND tenant_id = 1;
UPDATE sys_user SET department_id = 12, gender = 'male', remark = 'IT operations account' WHERE id = 4 AND tenant_id = 1;

INSERT INTO sys_permission (id, code, name) VALUES
(30, 'system:user:create', 'System user create'),
(31, 'system:user:update', 'System user update'),
(32, 'system:user:delete', 'System user delete');

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 1, id FROM sys_permission
WHERE code IN ('system:user:create', 'system:user:update', 'system:user:delete');
