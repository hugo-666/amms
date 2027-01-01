package com.macauskylink.amms.modules.sys;

/**
 * 系统管理业务错误码（角色管理）。
 */
public final class SysErrorCodes {

    /** 角色不存在 */
    public static final int ROLE_NOT_FOUND = 41001;
    /** 角色码已存在 */
    public static final int ROLE_CODE_EXISTS = 41002;
    /** 角色仍被用户绑定，不能删除 */
    public static final int ROLE_IN_USE = 41003;
    /** 内置角色受保护，不能修改或删除 */
    public static final int ROLE_BUILTIN = 41004;
    /** 权限码不存在 */
    public static final int PERMISSION_NOT_FOUND = 41005;
    /** 用户不存在 */
    public static final int USER_NOT_FOUND = 41006;
    /** 用户名已存在 */
    public static final int USER_USERNAME_EXISTS = 41007;
    /** 内置管理员或当前登录账号受保护，不能停用/删除/移除管理员角色 */
    public static final int USER_PROTECTED = 41008;
    /** 部门不存在 */
    public static final int DEPARTMENT_NOT_FOUND = 41009;
    /** 用户绑定的角色不存在 */
    public static final int USER_ROLE_NOT_FOUND = 41010;

    private SysErrorCodes() {
    }
}
