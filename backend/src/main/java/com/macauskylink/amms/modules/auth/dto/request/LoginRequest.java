package com.macauskylink.amms.modules.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 登录入参。captchaToken 为滑块拖动轨迹 JSON：{"track":[{"x":0,"t":0},...],"trackWidth":345}。
 */
public record LoginRequest(
        @NotBlank @Size(max = 64) String tenant,
        @NotBlank @Size(max = 64) String username,
        @NotBlank @Size(max = 128) String password,
        @NotBlank @Size(max = 64) String captchaId,
        @NotBlank @Size(max = 16384) String captchaToken) {
}
