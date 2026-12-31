-- V2 认证与权限基础表：租户、用户、角色、权限及关联表。
-- 说明：sys_permission 为全局权限码字典（跨租户共享），其余业务表均带 tenant_id。
-- 关联表（sys_user_role / sys_role_permission）为物理关系表，不设 logic delete。

CREATE TABLE sys_tenant (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    status TINYINT NOT NULL DEFAULT 1 COMMENT '1 启用 0 停用',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_tenant_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='租户';

CREATE TABLE sys_user (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    username VARCHAR(64) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    nickname VARCHAR(64) NOT NULL,
    company VARCHAR(128) NULL,
    locale VARCHAR(16) NOT NULL DEFAULT 'en-US',
    timezone VARCHAR(64) NOT NULL DEFAULT 'UTC',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '1 启用 0 停用',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_user_tenant_username (tenant_id, username),
    KEY idx_sys_user_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户';

CREATE TABLE sys_role (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(64) NOT NULL,
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_role_tenant_code (tenant_id, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色';

CREATE TABLE sys_permission (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(128) NOT NULL,
    name VARCHAR(128) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_permission_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='权限码字典';

CREATE TABLE sys_user_role (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_user_role (user_id, role_id),
    KEY idx_sys_user_role_role (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户-角色';

CREATE TABLE sys_role_permission (
    id BIGINT NOT NULL AUTO_INCREMENT,
    role_id BIGINT NOT NULL,
    permission_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_role_permission (role_id, permission_id),
    KEY idx_sys_role_permission_permission (permission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='角色-权限';

-- 演示种子数据（与前端开发期 mock 账号一致；生产部署后必须修改默认密码）
-- admin / 123456，vben / vben123，observer / observer123，密码均为 BCrypt 哈希。
INSERT INTO sys_tenant (id, code, name, status) VALUES (1, 'macau-skylink', 'Macau Skylink', 1);

INSERT INTO sys_user (id, tenant_id, username, password_hash, nickname, company, locale, timezone, status) VALUES
(1, 1, 'admin', '$2a$10$JT9hgczOEhXVcbDHRpfFYey54SRBR9FrLBuU.f1BofkRl/ddttKDy', 'Administrator', 'Macau Skylink International Cargo Airlines', 'en-US', 'Asia/Macau', 1),
(2, 1, 'vben', '$2a$10$qzBxLwB9sFj5a3ZLCCfxWuvb27Wc7Ndq.7wQdi2Q3xxsdZTIEKgW6', 'Engineer', 'Macau Skylink International Cargo Airlines', 'en-US', 'Asia/Macau', 1),
(3, 1, 'observer', '$2a$10$.1s5wzyTzyUFUwYvWCmx.e7Tm43GtvrZW8ueS0GU76xBMTAcvUKEe', 'Observer', 'Macau Skylink International Cargo Airlines', 'en-US', 'Asia/Macau', 1);

INSERT INTO sys_role (id, tenant_id, code, name) VALUES
(1, 1, 'admin', 'Administrator'),
(2, 1, 'engineer', 'Engineer'),
(3, 1, 'observer', 'Observer');

-- 权限码与 frontend/src/config/permissions.ts 保持一致
INSERT INTO sys_permission (id, code, name) VALUES
(1, 'system:account:list', 'System account list'),
(2, 'system:role:list', 'System role list'),
(3, 'system:menu:list', 'System menu list'),
(4, 'system:department:list', 'System department list'),
(5, 'system:company:list', 'System company list'),
(6, 'system:dictionary:list', 'System dictionary list'),
(7, 'system:workflow:list', 'System workflow list'),
(8, 'system:job:list', 'System job list'),
(9, 'system:page:list', 'System page list'),
(10, 'system:log:login:list', 'Login log list'),
(11, 'system:log:operation:list', 'Operation log list'),
(12, 'market:moduhub:list', 'Module hub list'),
(13, 'market:plughub:list', 'Plugin hub list');

INSERT INTO sys_user_role (user_id, role_id) VALUES (1, 1), (2, 2), (3, 3);

-- admin 拥有全部权限；engineer 仅账号与角色页；observer 无权限
INSERT INTO sys_role_permission (role_id, permission_id) SELECT 1, id FROM sys_permission;
INSERT INTO sys_role_permission (role_id, permission_id) VALUES (2, 1), (2, 2);
