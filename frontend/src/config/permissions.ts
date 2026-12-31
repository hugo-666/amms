// Permission code catalog shared by route meta and menu nodes.
// The backend returns these codes in `GET /auth/me` (`permissions: string[]`).
// Matching rules: exact match, `*` grants everything, `prefix:*` grants every code under that prefix.

export const PERMISSIONS = {
  systemAccountList: 'system:account:list',
  systemRoleList: 'system:role:list',
  systemRoleCreate: 'system:role:create',
  systemRoleUpdate: 'system:role:update',
  systemRoleDelete: 'system:role:delete',
  systemMenuList: 'system:menu:list',
  systemDepartmentList: 'system:department:list',
  systemCompanyList: 'system:company:list',
  systemDictionaryList: 'system:dictionary:list',
  systemWorkflowList: 'system:workflow:list',
  systemJobList: 'system:job:list',
  systemPageList: 'system:page:list',
  systemLoginLogList: 'system:log:login:list',
  systemOperationLogList: 'system:log:operation:list',
  marketModuhubList: 'market:moduhub:list',
  marketPlughubList: 'market:plughub:list',
} as const

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]
