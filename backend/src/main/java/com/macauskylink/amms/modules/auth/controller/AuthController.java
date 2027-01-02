package com.macauskylink.amms.modules.auth.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.auth.dto.request.LoginRequest;
import com.macauskylink.amms.modules.auth.dto.response.CurrentUserResponse;
import com.macauskylink.amms.modules.auth.dto.response.LoginResponse;
import com.macauskylink.amms.modules.auth.dto.response.PublicTenantResponse;
import com.macauskylink.amms.modules.auth.service.AuthService;
import com.macauskylink.amms.modules.auth.service.AuthTokens;
import com.macauskylink.amms.security.AuthCookies;
import com.macauskylink.amms.security.AuthPrincipal;
import com.macauskylink.amms.security.SecurityProperties;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.List;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 认证接口：登录、刷新、登出、当前用户。
 * 访问令牌在响应体返回（前端放 Authorization 头）；刷新令牌只通过 HttpOnly Cookie 下发。
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final SecurityProperties securityProperties;

    public AuthController(AuthService authService, SecurityProperties securityProperties) {
        this.authService = authService;
        this.securityProperties = securityProperties;
    }

    @GetMapping("/tenants")
    public ApiResponse<List<PublicTenantResponse>> tenants() {
        return ApiResponse.ok(authService.listPublicTenants());
    }

    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(
            @Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        AuthTokens tokens = authService.login(request);
        writeRefreshCookie(response, tokens.refreshToken(), tokens.refreshMaxAgeSeconds());
        return ApiResponse.ok(new LoginResponse(tokens.accessToken(), tokens.expiresIn()));
    }

    @PostMapping("/refresh")
    public ApiResponse<LoginResponse> refresh(
            @CookieValue(name = AuthCookies.REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse response) {
        AuthTokens tokens = authService.refresh(refreshToken);
        writeRefreshCookie(response, tokens.refreshToken(), tokens.refreshMaxAgeSeconds());
        return ApiResponse.ok(new LoginResponse(tokens.accessToken(), tokens.expiresIn()));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @CookieValue(name = AuthCookies.REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse response) {
        authService.logout(refreshToken);
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                AuthCookies.clear(securityProperties.getCookie().isSecure()).toString());
        return ApiResponse.ok();
    }

    @GetMapping("/me")
    public ApiResponse<CurrentUserResponse> me(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(authService.currentUser(principal));
    }

    private void writeRefreshCookie(HttpServletResponse response, String token, long maxAgeSeconds) {
        response.addHeader(
                HttpHeaders.SET_COOKIE,
                AuthCookies.refresh(
                                token,
                                Duration.ofSeconds(maxAgeSeconds),
                                securityProperties.getCookie().isSecure())
                        .toString());
    }
}
