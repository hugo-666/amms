package com.macauskylink.amms.modules.platform;

/** 平台管理（Platform Console）业务错误码。 */
public final class PlatformErrorCodes {

    /** 租户不存在 */
    public static final int TENANT_NOT_FOUND = 44001;
    /** 租户码已存在 */
    public static final int TENANT_CODE_EXISTS = 44002;
    /** 平台租户受保护，不可修改或删除 */
    public static final int TENANT_PLATFORM_PROTECTED = 44003;
    /** 租户下仍有用户，不可删除 */
    public static final int TENANT_HAS_USERS = 44004;
    /** 基线租户不存在，无法初始化 */
    public static final int BASELINE_NOT_FOUND = 44005;
    /** 初始化参数不合法 */
    public static final int INVALID_INITIALIZATION = 44006;
    /** 模块不存在 */
    public static final int MODULE_NOT_FOUND = 44007;
    /** 公司不存在 */
    public static final int COMPANY_NOT_FOUND = 44008;
    /** 公司下仍有子组织或用户，不可删除 */
    public static final int COMPANY_IN_USE = 44009;

    private PlatformErrorCodes() {
    }
}
