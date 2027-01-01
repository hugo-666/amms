package com.macauskylink.amms.modules.sys.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** 更新用户：用户名不可改；password 为 null 表示保持原密码；roleCodes 为 null 表示不调整角色。 */
public record UserUpdateRequest(
        @NotBlank @Size(max = 64) String nickname,
        @Size(min = 6, max = 64) String password,
        @Pattern(regexp = "male|female|unknown", message = "gender must be male, female or unknown")
                String gender,
        @Min(0) @Max(1) Integer status,
        Long departmentId,
        @Size(max = 255) String remark,
        @Size(max = 20) List<String> roleCodes) {
}
