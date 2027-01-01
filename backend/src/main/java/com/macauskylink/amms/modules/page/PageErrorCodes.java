package com.macauskylink.amms.modules.page;

/** 页面配置与菜单管理业务错误码。 */
public final class PageErrorCodes {

    public static final int MENU_NOT_FOUND = 42001;
    public static final int MENU_CODE_EXISTS = 42002;
    public static final int MENU_BUILTIN = 42003;
    public static final int PAGE_NOT_FOUND = 42004;
    public static final int PAGE_CODE_EXISTS = 42005;
    public static final int PAGE_BUILTIN = 42006;
    public static final int PAGE_NOT_PUBLISHED = 42007;
    public static final int PRESET_NOT_FOUND = 42008;
    public static final int PRESET_BUILTIN = 42009;
    public static final int INVALID_LAYOUT = 42010;
    public static final int MENU_HAS_CHILDREN = 42011;
    public static final int PRESET_NAME_EXISTS = 42012;

    private PageErrorCodes() {
    }
}
