package com.macauskylink.amms.modules.sys.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** 角色更新：角色码不可修改，只允许改名称与权限集合。 */
public record RoleUpdateRequest(
        @NotBlank @Size(max = 64) String name,
        @NotNull @Size(max = 200) List<String> permissionCodes) {
}
