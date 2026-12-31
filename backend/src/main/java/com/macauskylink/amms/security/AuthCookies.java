package com.macauskylink.amms.security;

import java.time.Duration;
import org.springframework.http.ResponseCookie;

/**
 * 刷新令牌 Cookie 约定：HttpOnly + SameSite=Lax，仅发送到 /api/v1/auth 下的接口。
 */
public final class AuthCookies {

    public static final String REFRESH_COOKIE = "amms_refresh";
    public static final String REFRESH_PATH = "/api/v1/auth";

    private AuthCookies() {
    }

    public static ResponseCookie refresh(String token, Duration maxAge, boolean secure) {
        return ResponseCookie.from(REFRESH_COOKIE, token)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(REFRESH_PATH)
                .maxAge(maxAge)
                .build();
    }

    public static ResponseCookie clear(boolean secure) {
        return ResponseCookie.from(REFRESH_COOKIE, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(REFRESH_PATH)
                .maxAge(Duration.ZERO)
                .build();
    }
}
