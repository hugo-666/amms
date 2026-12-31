package com.macauskylink.amms.modules.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 登录入参。
 */
public record LoginRequest(
        @NotBlank @Size(max = 64) String tenant,
        @NotBlank @Size(max = 64) String username,
        @NotBlank @Size(max = 128) String password) {
}
