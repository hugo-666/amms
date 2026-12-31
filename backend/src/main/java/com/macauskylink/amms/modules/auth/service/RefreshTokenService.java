package com.macauskylink.amms.modules.auth.service;

import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.security.SecurityProperties;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.Base64;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

/**
 * 刷新令牌：不透明随机串，Redis 存储 userId（TTL 默认 7 天），每次刷新即旋转，旧令牌立即失效。
 */
@Service
public class RefreshTokenService {

    private static final String KEY_PREFIX = "amms:auth:refresh:";
    private static final int TOKEN_BYTES = 32;

    private final SecureRandom secureRandom = new SecureRandom();
    private final StringRedisTemplate redis;
    private final Duration refreshTtl;

    public RefreshTokenService(StringRedisTemplate redis, SecurityProperties properties) {
        this.redis = redis;
        this.refreshTtl = properties.getJwt().getRefreshTtl();
    }

    public String issue(Long userId) {
        byte[] bytes = new byte[TOKEN_BYTES];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        redis.opsForValue().set(KEY_PREFIX + token, String.valueOf(userId), refreshTtl);
        return token;
    }

    /** 校验并旋转刷新令牌：旧令牌立即失效；无效时抛 401 业务异常 */
    public RotatedToken rotate(String token) {
        if (token == null || token.isBlank()) {
            throw BusinessException.unauthorized(AuthErrorCodes.REFRESH_TOKEN_INVALID, "Missing refresh token");
        }
        String userIdValue = redis.opsForValue().getAndDelete(KEY_PREFIX + token);
        if (userIdValue == null) {
            throw BusinessException.unauthorized(
                    AuthErrorCodes.REFRESH_TOKEN_INVALID, "Refresh token is invalid or expired");
        }
        long userId;
        try {
            userId = Long.parseLong(userIdValue);
        } catch (NumberFormatException ex) {
            throw BusinessException.unauthorized(
                    AuthErrorCodes.REFRESH_TOKEN_INVALID, "Refresh token is invalid or expired");
        }
        return new RotatedToken(userId, issue(userId));
    }

    public void revoke(String token) {
        if (token == null || token.isBlank()) {
            return;
        }
        redis.delete(KEY_PREFIX + token);
    }

    public long refreshTtlSeconds() {
        return refreshTtl.toSeconds();
    }

    public record RotatedToken(Long userId, String token) {
    }
}
