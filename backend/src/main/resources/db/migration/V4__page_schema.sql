-- V4 页面配置体系与 IT 运维权限域。
-- 1) 菜单管理由前端静态转为后端下发 + 权限设置；
-- 2) 页面元数据、常用插件预设、发布版本留痕；
-- 3) 独立内置角色 it_ops 独占页面设置/发布/预设/数据源权限，普通管理员不可触碰。

UPDATE sys_permission
SET code = 'system:user:list', name = 'System user list'
WHERE code = 'system:account:list' AND deleted = 0;

INSERT INTO sys_permission (id, code, name) VALUES
(17, 'system:menu:create', 'System menu create'),
(18, 'system:menu:update', 'System menu update'),
(19, 'system:menu:delete', 'System menu delete'),
(20, 'system:page:design', 'System page design'),
(21, 'system:page:publish', 'System page publish'),
(22, 'widget:preset:manage', 'Widget preset manage'),
(23, 'system:data-query:manage', 'System data query manage');

-- IT 运维账号与内置角色（密码 itops123，生产部署后必须修改）
INSERT INTO sys_user (id, tenant_id, username, password_hash, nickname, company, locale, timezone, status) VALUES
(4, 1, 'itops', '$2a$10$prayqUKpRsXtlhdrYF1xbucV7DvBT3vVr/2cpsBWSIhs7/iih/Nj2', 'IT Operations', 'Macau Skylink International Cargo Airlines', 'en-US', 'Asia/Macau', 1);

INSERT INTO sys_role (id, tenant_id, code, name, builtin) VALUES
(4, 1, 'it_ops', 'IT Operations', 1);

INSERT INTO sys_user_role (user_id, role_id) VALUES (4, 4);

INSERT INTO sys_role_permission (role_id, permission_id)
SELECT 4, id FROM sys_permission
WHERE code IN (
    'system:user:list', 'system:role:list',
    'system:menu:list', 'system:menu:create', 'system:menu:update', 'system:menu:delete',
    'system:page:list', 'system:page:design', 'system:page:publish',
    'widget:preset:manage', 'system:data-query:manage',
    'market:plughub:list'
);

CREATE TABLE sys_menu (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    parent_id BIGINT NULL COMMENT '父菜单 ID；NULL 为根节点',
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    i18n_key VARCHAR(64) NULL,
    icon VARCHAR(64) NULL,
    path VARCHAR(255) NOT NULL,
    component VARCHAR(128) NULL,
    module VARCHAR(64) NULL,
    permission VARCHAR(128) NULL COMMENT '可见/可访问所需权限码；NULL 表示已认证即可',
    keywords VARCHAR(255) NULL,
    sort INT NOT NULL DEFAULT 0,
    visible TINYINT NOT NULL DEFAULT 1,
    builtin TINYINT NOT NULL DEFAULT 0 COMMENT '1 内置系统菜单，不可删除',
    page_id BIGINT NULL COMMENT '关联页面 ID；新建菜单时自动创建对应页面',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_menu_tenant_code (tenant_id, code),
    KEY idx_sys_menu_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='菜单与权限设置';

CREATE TABLE sys_page (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    render_mode VARCHAR(16) NOT NULL DEFAULT 'placeholder' COMMENT 'placeholder|schema|static',
    layout_json LONGTEXT NULL COMMENT '草稿布局：插件展示规则集合',
    version INT NOT NULL DEFAULT 0 COMMENT '草稿版本号',
    status VARCHAR(16) NOT NULL DEFAULT 'draft' COMMENT 'draft|published',
    published_layout_json LONGTEXT NULL COMMENT '已发布布局快照；未发布时为 NULL',
    published_version INT NOT NULL DEFAULT 0,
    permission VARCHAR(128) NULL COMMENT '页面访问所需权限码',
    menu_id BIGINT NULL,
    builtin TINYINT NOT NULL DEFAULT 0 COMMENT '1 内置静态页面，不可切换为 schema',
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_page_tenant_code (tenant_id, code),
    KEY idx_sys_page_menu (menu_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='页面元数据与布局规则';

CREATE TABLE widget_preset (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    plugin_key VARCHAR(32) NOT NULL COMMENT 'search|table|treeTable|flow|form|tree',
    name VARCHAR(128) NOT NULL,
    config_json LONGTEXT NOT NULL COMMENT '插件展示规则；页面选用时 copy-on-use',
    query_id BIGINT NULL COMMENT '预留：P2 数据源查询 ID',
    builtin TINYINT NOT NULL DEFAULT 0,
    sort INT NOT NULL DEFAULT 0,
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_widget_preset_tenant_key_name (tenant_id, plugin_key, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='常用插件预设库';

CREATE TABLE sys_page_version (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    page_id BIGINT NOT NULL,
    version INT NOT NULL,
    layout_json LONGTEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'published' COMMENT 'published|rolled_back',
    operator VARCHAR(64) NOT NULL,
    change_note VARCHAR(255) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_page_version (page_id, version),
    KEY idx_sys_page_version_page (page_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='页面发布与回滚留痕';

CREATE TABLE sys_data_query (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tenant_id BIGINT NOT NULL,
    code VARCHAR(64) NOT NULL,
    name VARCHAR(128) NOT NULL,
    type VARCHAR(16) NOT NULL DEFAULT 'TABLE' COMMENT 'TABLE|SQL|API；P2 启用',
    resource VARCHAR(255) NULL,
    params_schema LONGTEXT NULL,
    columns_meta LONGTEXT NULL,
    row_filter VARCHAR(512) NULL,
    created_by VARCHAR(64) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(64) NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted TINYINT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_sys_data_query_tenant_code (tenant_id, code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='数据源查询白名单（P2）';

-- 现有前端静态菜单全部入库，权限码与 router meta / menu-data.ts 对齐
INSERT INTO sys_menu (id, tenant_id, parent_id, code, name, i18n_key, icon, path, module, permission, keywords, sort, visible, builtin) VALUES
(1, 1, NULL, 'workbench', 'Workbench', 'workbench', 'LayoutDashboard', '/workbench', NULL, NULL, 'gzt workbench dashboard home', 1, 1, 1),
(2, 1, NULL, 'system', 'System', 'system', 'Settings', '', 'systemManagement', NULL, NULL, 2, 1, 1),
(3, 1, 2, 'user', 'User Management', 'user', 'User', '/system/user', NULL, 'system:user:list', 'yhgl user management', 1, 1, 1),
(4, 1, 2, 'role', 'Roles', 'role', 'Shield', '/system/role', NULL, 'system:role:list', 'jsgl role permission', 2, 1, 1),
(5, 1, 2, 'menu', 'Menus', 'menu', 'ListTree', '/system/menu', NULL, 'system:menu:update', 'cdgl menu navigation', 3, 1, 1),
(6, 1, 2, 'department', 'Departments', 'department', 'Network', '/system/department', NULL, 'system:department:list', 'bmgl department org', 4, 1, 1),
(7, 1, 2, 'company', 'Company Settings', 'company', 'Building2', '/system/company', NULL, 'system:company:list', 'gspz company tenant', 5, 1, 1),
(8, 1, 2, 'dictionary', 'Dictionaries', 'dictionary', 'BookOpen', '/system/dictionary', NULL, 'system:dictionary:list', 'zdgl dictionary dict', 6, 1, 1),
(9, 1, 2, 'workflow', 'Workflows', 'workflow', 'Workflow', '/system/workflow', NULL, 'system:workflow:list', 'lcgl workflow process', 7, 1, 1),
(10, 1, 2, 'job', 'Scheduled Tasks', 'job', 'Timer', '/system/job', NULL, 'system:job:list', 'dsrw scheduler job task', 8, 1, 1),
(11, 1, 2, 'page', 'Page Management', 'page', 'LayoutGrid', '/system/page', NULL, 'system:page:design', 'ymgl page', 9, 1, 1),
(12, 1, 2, 'log', 'System Logs', 'log', 'ScrollText', '', NULL, NULL, 'xtrz log audit', 10, 1, 1),
(13, 1, 12, 'loginLog', 'Login Logs', 'loginLog', 'LogIn', '/system/log/login', NULL, 'system:log:login:list', 'dlrz login log', 1, 1, 1),
(14, 1, 12, 'operationLog', 'Operation Logs', 'operationLog', 'ClipboardList', '/system/log/operation', NULL, 'system:log:operation:list', 'czrz operation log audit', 2, 1, 1),
(15, 1, NULL, 'market', 'Marketplace', 'market', 'ShoppingCart', '', 'marketplace', NULL, NULL, 3, 1, 1),
(16, 1, 15, 'moduhub', 'Module Hub', 'moduhub', 'Package', '/project/moduhub', NULL, 'market:moduhub:list', 'mkzx moduhub module', 1, 1, 1),
(17, 1, 15, 'plughub', 'Plugin Hub', 'plughub', 'Plug', '/project/plughub', NULL, 'market:plughub:list', 'cjsn plughub plugin', 2, 1, 1),
(18, 1, NULL, 'about', 'About', 'about', 'Info', '/about', 'aboutPage', NULL, 'gy about info', 4, 1, 1);

-- 静态菜单对应的内置页面记录（render_mode = static，不生成第二套组件）
INSERT INTO sys_page (id, tenant_id, code, name, render_mode, version, status, published_version, permission, menu_id, builtin, created_by)
SELECT NULL, 1, m.code, m.name, 'static', 1, 'published', 1, m.permission, m.id, 1, 'system'
FROM sys_menu m
WHERE m.tenant_id = 1 AND m.path <> '';

UPDATE sys_menu m
JOIN sys_page p ON p.menu_id = m.id AND p.tenant_id = m.tenant_id
SET m.page_id = p.id;

-- 常用表格预设（IT 运维在页面设置中选用，copy-on-use）
INSERT INTO widget_preset (tenant_id, plugin_key, name, config_json, builtin, sort, created_by) VALUES
(1, 'table', 'Standard Table',
 '{"showToolbar":true,"showIndex":true,"showSelection":false,"sortable":false,"filterable":false,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":true,"showClearFilter":false,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}',
 1, 1, 'system'),
(1, 'table', 'Editable Data Table',
 '{"showToolbar":true,"showIndex":true,"showSelection":true,"sortable":true,"filterable":true,"editable":true,"fixable":true,"useSearch":false,"importable":true,"exportable":true,"showClearFilter":true,"refreshable":true,"fullscreenable":true,"showColumnSettings":true,"bordered":true,"striped":true,"segmented":true,"paginate":true,"showTotal":true,"showPageSize":true,"pageSize":10,"columns":[]}',
 1, 2, 'system'),
(1, 'table', 'Compact Readonly Table',
 '{"showToolbar":false,"showIndex":false,"showSelection":false,"sortable":false,"filterable":false,"editable":false,"fixable":false,"useSearch":false,"importable":false,"exportable":false,"showClearFilter":false,"refreshable":false,"fullscreenable":false,"showColumnSettings":false,"bordered":true,"striped":false,"segmented":false,"paginate":false,"showTotal":false,"showPageSize":false,"pageSize":10,"columns":[]}',
 1, 3, 'system');
