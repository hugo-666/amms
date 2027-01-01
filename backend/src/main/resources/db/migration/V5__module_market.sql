-- V5 模块中心：业务模块与子部件目录、租户订阅启用、菜单/页面来源隔离。
-- 订阅启用不涉订单/计费/有效期；子部件唯一实例，sys_page.code 直接使用子部件 page_code。

INSERT INTO sys_permission (id, code, name) VALUES
(24, 'market:module:manage', 'Market module builder manage'),
(25, 'market:module:subscribe', 'Market module subscribe'),
(26, 'maintenance:workorder:list', 'Maintenance work order list'),
(27, 'maintenance:approval:list', 'Maintenance approval list'),
(28, 'mro:release:list', 'MRO release record list'),
(29, 'mro:stock:list', 'MRO stock inquiry');

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 4, id FROM sys_permission
WHERE code IN ('market:module:manage', 'market:module:subscribe', 'market:moduhub:list');

ALTER TABLE sys_menu
    ADD COLUMN source VARCHAR(16) NOT NULL DEFAULT 'manual' COMMENT 'manual|module',
    ADD COLUMN source_id BIGINT NULL COMMENT 'source=module 时指向 biz_module 或 biz_module_component';

ALTER TABLE sys_page
    ADD COLUMN source VARCHAR(16) NOT NULL DEFAULT 'manual' COMMENT 'manual|module',
    ADD COLUMN source_id BIGINT NULL COMMENT 'source=module 时指向 biz_module_component',
    ADD COLUMN module_id BIGINT NULL COMMENT '来源模块 ID';

CREATE TABLE biz_module (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    description VARCHAR(512) NULL,
    icon VARCHAR(64) NULL,
    category VARCHAR(64) NULL,
    version INT NOT NULL DEFAULT 1,
    status VARCHAR(16) NOT NULL DEFAULT 'draft' COMMENT 'draft|published',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_biz_module_tenant_code (tenant_id, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='业务模块产品目录';

CREATE TABLE biz_module_component (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    module_id BIGINT NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    page_code VARCHAR(64) NOT NULL COMMENT '对应 sys_page.code 与 /p/<page_code>',
    icon VARCHAR(64) NULL,
    permission VARCHAR(128) NULL,
    layout_json LONGTEXT NOT NULL COMMENT '订阅时 copy-on-use 的默认展示规则',
    sort INT NOT NULL DEFAULT 0,
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_biz_component_module_code (tenant_id, module_id, code),
    UNIQUE KEY uk_biz_component_page_code (tenant_id, page_code),
    KEY idx_biz_component_module (module_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='业务模块子部件目录';

CREATE TABLE tenant_module_subscription (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    module_id BIGINT NOT NULL,
    module_version INT NOT NULL DEFAULT 1,
    status VARCHAR(16) NOT NULL DEFAULT 'active' COMMENT 'active|inactive',
    subscribed_by VARCHAR(64) NULL,
    subscribed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_tenant_module_subscription (tenant_id, module_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='租户模块订阅启用记录';

CREATE TABLE tenant_subscription_component (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    subscription_id BIGINT NOT NULL,
    component_id BIGINT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_subscription_component (subscription_id, component_id),
    KEY idx_subscription_component_component (component_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订阅勾选的子部件';

-- 示例业务模块与子部件（已发布，可直接订阅启用）
INSERT INTO biz_module (id, tenant_id, code, name, description, icon, category, version, status, created_by) VALUES
(1, 1, 'maintenance', 'Maintenance Management', 'Work orders and approval workflows for aircraft maintenance', 'Wrench', 'Maintenance', 1, 'published', 'system'),
(2, 1, 'mro_release', 'MRO & Release Control', 'Release records and spare parts inquiry for MRO operations', 'ShieldCheck', 'Engineering', 1, 'published', 'system');

INSERT INTO biz_module_component (tenant_id, module_id, code, name, page_code, icon, permission, layout_json, sort, created_by) VALUES
(1, 1, 'work_order_list', 'Work Order List', 'work_order_list', 'ClipboardList', 'maintenance:workorder:list',
 '{"items":[{"key":"table","rules":{"showToolbar":true,"showIndex":true,"showSelection":true,"sortable":true,"filterable":true,"editable":true,"fixable":true,"useSearch":false,"importable":true,"exportable":true,"showClearFilter":true,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}}]}',
 1, 'system'),
(1, 1, 'work_order_approval', 'Work Order Approval', 'work_order_approval', 'Workflow', 'maintenance:approval:list',
 '{"items":[{"key":"table","rules":{"showToolbar":true,"showIndex":true,"showSelection":false,"sortable":true,"filterable":true,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":true,"showClearFilter":true,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}}]}',
 2, 'system'),
(1, 2, 'release_record', 'Release Records', 'release_record', 'ShieldCheck', 'mro:release:list',
 '{"items":[{"key":"table","rules":{"showToolbar":true,"showIndex":true,"showSelection":false,"sortable":true,"filterable":true,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":true,"showClearFilter":true,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}}]}',
 1, 'system'),
(1, 2, 'stock_inquiry', 'Stock Inquiry', 'stock_inquiry', 'Package', 'mro:stock:list',
 '{"items":[{"key":"table","rules":{"showToolbar":false,"showIndex":false,"showSelection":false,"sortable":false,"filterable":false,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":false,"showClearFilter":false,"refreshable":false,"fullscreenable":false,"showColumnSettings":false,"bordered":true,"striped":false,"segmented":false,"paginate":false,"showTotal":false,"showPageSize":false,"pageSize":10,"columns":[]}}]}',
 2, 'system');
