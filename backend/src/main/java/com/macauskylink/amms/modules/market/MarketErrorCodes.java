package com.macauskylink.amms.modules.market;

/** 模块中心与订阅启用业务错误码。 */
public final class MarketErrorCodes {

    public static final int MODULE_NOT_FOUND = 43001;
    public static final int MODULE_CODE_EXISTS = 43002;
    public static final int MODULE_NOT_PUBLISHED = 43003;
    public static final int MODULE_SUBSCRIBED = 43004;
    public static final int COMPONENT_NOT_FOUND = 43005;
    public static final int COMPONENT_CODE_EXISTS = 43006;
    public static final int COMPONENT_PAGE_CODE_EXISTS = 43007;
    public static final int COMPONENT_EMPTY = 43008;
    public static final int COMPONENT_IN_USE = 43009;
    public static final int SUBSCRIPTION_INVALID = 43010;
    public static final int MENU_MODULE_MANAGED = 43011;
    public static final int INVALID_LAYOUT = 43012;
    public static final int MODULE_LICENSE_EXPIRED = 43013;

    private MarketErrorCodes() {
    }
}
