package com.macauskylink.amms.modules.sys.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** 新建用户：用户名 2-32 位小写字母开头（可含数字、点、-、_），密码 6-64 位。 */
public record UserCreateRequest(
        @NotBlank
                @Pattern(
                        regexp = "^[a-z][a-z0-9_.-]{1,31}$",
                        message = "username must be 2-32 chars starting with a lowercase letter")
                String username,
        @NotBlank @Size(max = 64) String nickname,
        @NotBlank @Size(min = 6, max = 64) String password,
        @Pattern(regexp = "male|female|unknown", message = "gender must be male, female or unknown")
                String gender,
        @Min(0) @Max(1) Integer status,
        Long departmentId,
        @Size(max = 255) String remark,
        @Size(max = 20) List<String> roleCodes) {
}
