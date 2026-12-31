package com.macauskylink.amms.modules.auth.service;

/**
 * 认证成功后的令牌对：access / refresh。refresh 由 Controller 写入 HttpOnly Cookie。
 */
public record AuthTokens(String accessToken, long expiresIn, String refreshToken, long refreshMaxAgeSeconds) {
}
