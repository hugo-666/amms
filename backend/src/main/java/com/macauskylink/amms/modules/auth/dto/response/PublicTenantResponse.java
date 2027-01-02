package com.macauskylink.amms.modules.auth.dto.response;

/** 登录页公开租户选项：仅暴露租户码与显示名，不泄露管理信息。 */
public record PublicTenantResponse(String code, String name, String nameEn) {
}
