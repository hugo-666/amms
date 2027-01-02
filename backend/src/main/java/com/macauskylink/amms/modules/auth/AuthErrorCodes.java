package com.macauskylink.amms.modules.auth;

/**
 * 认证相关业务错误码（与前端 login/refresh 流程约定）。
 */
public final class AuthErrorCodes {

    /** 用户名或密码错误 */
    public static final int BAD_CREDENTIALS = 40002;
    /** 账号已停用 */
    public static final int ACCOUNT_DISABLED = 40003;
    /** 租户不存在或已停用 */
    public static final int TENANT_UNAVAILABLE = 40004;
    /** 租户使用授权已到期 */
    public static final int TENANT_LICENSE_EXPIRED = 40005;
    /** 刷新令牌无效、过期或已使用（HTTP 401） */
    public static final int REFRESH_TOKEN_INVALID = 40101;
    /** 会话失效：用户已删除或停用（HTTP 401） */
    public static final int SESSION_INVALID = 40102;

    private AuthErrorCodes() {
    }
}
