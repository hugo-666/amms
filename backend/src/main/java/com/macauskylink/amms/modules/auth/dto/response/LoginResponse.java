package com.macauskylink.amms.modules.auth.dto.response;

/**
 * 登录/刷新响应：access token 与剩余有效期（秒）；刷新令牌通过 HttpOnly Cookie 下发。
 */
public record LoginResponse(String token, long expiresIn) {
}
