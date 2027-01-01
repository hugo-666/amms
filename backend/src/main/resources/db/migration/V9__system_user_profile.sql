-- V9 用户档案补齐：英文名、员工号、用户类型、邮箱、手机号、账号有效期/过期/锁定。
-- 维护人/维护时间复用 sys_user.updated_by / updated_at。
ALTER TABLE sys_user
    ADD COLUMN english_name VARCHAR(64) NULL COMMENT '英文名' AFTER nickname,
    ADD COLUMN employee_no VARCHAR(32) NULL COMMENT '员工号' AFTER english_name,
    ADD COLUMN user_type VARCHAR(32) NOT NULL DEFAULT 'general' COMMENT 'general|auditor|administrator' AFTER employee_no,
    ADD COLUMN email VARCHAR(128) NULL COMMENT '邮箱' AFTER user_type,
    ADD COLUMN phone VARCHAR(32) NULL COMMENT '手机号' AFTER email,
    ADD COLUMN account_valid_until DATE NULL COMMENT '账号有效期' AFTER phone,
    ADD COLUMN account_expired TINYINT NOT NULL DEFAULT 0 COMMENT '账户过期 1是 0否' AFTER account_valid_until,
    ADD COLUMN account_locked TINYINT NOT NULL DEFAULT 0 COMMENT '账号锁定 1是 0否' AFTER account_expired;

-- 内置账号的中英文名与档案种子（中文名用于中文界面，英文名用于英文界面）
UPDATE sys_user SET nickname = '系统管理员', english_name = 'Administrator', employee_no = 'S0001',
    user_type = 'administrator', email = 'admin@macauskylink.com', phone = '+853 2888 0001'
WHERE tenant_id = 1 AND username = 'admin';
UPDATE sys_user SET nickname = '审核员', english_name = 'Auditor', employee_no = 'S0002',
    user_type = 'auditor', email = 'auditor@macauskylink.com', phone = '+853 2888 0002'
WHERE tenant_id = 1 AND username = 'vben';
UPDATE sys_user SET nickname = '观察员', english_name = 'Observer', employee_no = 'S0003',
    user_type = 'general', email = 'observer@macauskylink.com', phone = '+853 2888 0003'
WHERE tenant_id = 1 AND username = 'observer';
UPDATE sys_user SET nickname = '运维管理员', english_name = 'IT Operations', employee_no = 'S0004',
    user_type = 'administrator', email = 'itops@macauskylink.com', phone = '+853 2888 0004'
WHERE tenant_id = 1 AND username = 'itops';
