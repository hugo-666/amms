// Permission code catalog shared by route meta and menu nodes.
// The backend returns these codes in `GET /auth/me` (`permissions: string[]`).
// Matching rules: exact match, `*` grants everything, `prefix:*` grants every code under that prefix.

export const PERMISSIONS = {
  systemUserList: 'system:user:list',
  systemUserCreate: 'system:user:create',
  systemUserUpdate: 'system:user:update',
  systemUserDelete: 'system:user:delete',
  systemRoleList: 'system:role:list',
  systemRoleCreate: 'system:role:create',
  systemRoleUpdate: 'system:role:update',
  systemRoleDelete: 'system:role:delete',
  systemPermissionList: 'system:permission:list',
  systemMenuList: 'system:menu:list',
  systemMenuCreate: 'system:menu:create',
  systemMenuUpdate: 'system:menu:update',
  systemMenuDelete: 'system:menu:delete',
  systemDepartmentList: 'system:department:list',
  systemDepartmentCreate: 'system:department:create',
  systemDepartmentUpdate: 'system:department:update',
  systemDepartmentDelete: 'system:department:delete',
  systemCompanyList: 'system:company:list',
  systemDictionaryList: 'system:dictionary:list',
  systemWorkflowList: 'system:workflow:list',
  systemJobList: 'system:job:list',
  systemPageList: 'system:page:list',
  systemPageDesign: 'system:page:design',
  systemPagePublish: 'system:page:publish',
  widgetPresetManage: 'widget:preset:manage',
  systemDataQueryManage: 'system:data-query:manage',
  systemLoginLogList: 'system:log:login:list',
  systemOperationLogList: 'system:log:operation:list',
  marketModuhubList: 'market:moduhub:list',
  marketPlughubList: 'market:plughub:list',
  marketModuleManage: 'market:module:manage',
  marketModuleSubscribe: 'market:module:subscribe',
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
