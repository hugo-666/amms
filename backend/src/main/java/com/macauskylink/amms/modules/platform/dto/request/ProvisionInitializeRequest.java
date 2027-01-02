package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 租户初始化：复制基线菜单/页面/角色授权，并创建租户管理员账号。 */
public record ProvisionInitializeRequest(
        @NotNull Long tenantId,
        @NotBlank @Size(max = 64) @Pattern(regexp = "^[a-z][a-z0-9_.-]{1,63}$") String adminUsername,
        @NotBlank @Size(min = 6, max = 64) String adminPassword,
        @NotBlank @Size(max = 64) String adminNickname) {
}
