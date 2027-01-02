package com.macauskylink.amms.modules.auth.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.auth.dto.request.LoginRequest;
import com.macauskylink.amms.modules.auth.dto.response.CurrentUserResponse;
import com.macauskylink.amms.modules.auth.dto.response.PublicTenantResponse;
import com.macauskylink.amms.modules.auth.service.AuthService;
import com.macauskylink.amms.modules.auth.service.AuthTokens;
import com.macauskylink.amms.modules.auth.service.RefreshTokenService;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.mapper.SysUserMapper;
import com.macauskylink.amms.security.AuthPrincipal;
import com.macauskylink.amms.security.JwtService;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * 认证业务：租户校验 → 账号密码校验 → 签发 JWT + 刷新令牌；/me 返回角色与权限码。
 * 角色与权限每次实时查库（变更即时生效），刷新令牌存 Redis。
 */
@Service
public class AuthServiceImpl implements AuthService {

    private static final int STATUS_ENABLED = 1;
    private static final String DEFAULT_LOCALE = "en-US";
    private static final String DEFAULT_TIMEZONE = "UTC";

    private final SysTenantMapper tenantMapper;
    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final JwtService jwtService;

    public AuthServiceImpl(
            SysTenantMapper tenantMapper,
            SysUserMapper userMapper,
            SysRoleMapper roleMapper,
            PasswordEncoder passwordEncoder,
            RefreshTokenService refreshTokenService,
            JwtService jwtService) {
        this.tenantMapper = tenantMapper;
        this.userMapper = userMapper;
        this.roleMapper = roleMapper;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.jwtService = jwtService;
    }

    @Override
    public List<PublicTenantResponse> listPublicTenants() {
        return tenantMapper.selectList(Wrappers.<SysTenant>lambdaQuery()
                        .eq(SysTenant::getStatus, STATUS_ENABLED)
                        .orderByAsc(SysTenant::getId))
                .stream()
                .map(tenant -> new PublicTenantResponse(tenant.getCode(), tenant.getName(), tenant.getNameEn()))
                .toList();
    }

    @Override
    public AuthTokens login(LoginRequest request) {
        SysTenant tenant = tenantMapper.selectOne(Wrappers.<SysTenant>lambdaQuery()
                .eq(SysTenant::getCode, request.tenant().trim())
                .eq(SysTenant::getStatus, STATUS_ENABLED));
        if (tenant == null) {
            throw new BusinessException(AuthErrorCodes.TENANT_UNAVAILABLE, "Tenant is unavailable");
        }
        requireActiveLicense(tenant);

        SysUser user = userMapper.selectOne(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, tenant.getId())
                .eq(SysUser::getUsername, request.username().trim()));
        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BusinessException(AuthErrorCodes.BAD_CREDENTIALS, "Invalid username or password");
        }
        if (!isEnabled(user)) {
            throw new BusinessException(AuthErrorCodes.ACCOUNT_DISABLED, "Account is disabled");
        }
        return issueTokens(user, tenant);
    }

    @Override
    public AuthTokens refresh(String refreshToken) {
        RefreshTokenService.RotatedToken rotated = refreshTokenService.rotate(refreshToken);
        SysUser user = userMapper.selectById(rotated.userId());
        if (user == null || !isEnabled(user)) {
            refreshTokenService.revoke(rotated.token());
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Session is no longer valid");
        }
        SysTenant tenant = tenantMapper.selectById(user.getTenantId());
        if (tenant == null || !isEnabled(tenant.getStatus())) {
            refreshTokenService.revoke(rotated.token());
            throw BusinessException.unauthorized(AuthErrorCodes.TENANT_UNAVAILABLE, "Tenant is unavailable");
        }
        try {
            requireActiveLicense(tenant);
        } catch (BusinessException e) {
            refreshTokenService.revoke(rotated.token());
            throw e;
        }
        List<String> roles = roleMapper.selectCodesByUserId(user.getId());
        AuthPrincipal principal = new AuthPrincipal(user.getId(), user.getUsername(), tenant.getCode(), roles);
        String accessToken = jwtService.createAccessToken(principal);
        return new AuthTokens(
                accessToken,
                jwtService.accessTtlSeconds(),
                rotated.token(),
                refreshTokenService.refreshTtlSeconds());
    }

    @Override
    public void logout(String refreshToken) {
        refreshTokenService.revoke(refreshToken);
    }

    @Override
    public CurrentUserResponse currentUser(AuthPrincipal principal) {
        if (principal == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Unauthorized");
        }
        SysUser user = userMapper.selectById(principal.userId());
        if (user == null || !isEnabled(user)) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Session is no longer valid");
        }
        SysTenant tenant = tenantMapper.selectById(user.getTenantId());
        if (tenant == null || !isEnabled(tenant.getStatus())) {
            throw BusinessException.unauthorized(AuthErrorCodes.TENANT_UNAVAILABLE, "Tenant is unavailable");
        }
        List<String> roles = roleMapper.selectCodesByUserId(user.getId());
        Map<String, String> roleNames = new LinkedHashMap<>();
        for (Map<String, Object> row : roleMapper.selectCodeNameByUserId(user.getId())) {
            Object code = row.get("code");
            Object name = row.get("name");
            if (code != null && name != null) {
                roleNames.put(String.valueOf(code), String.valueOf(name));
            }
        }
        List<String> permissions = roleMapper.selectPermissionCodesByUserId(user.getId());
        String nickname = user.getNickname() == null || user.getNickname().isBlank()
                ? user.getUsername()
                : user.getNickname();
        return new CurrentUserResponse(
                String.valueOf(user.getId()),
                user.getUsername(),
                nickname,
                tenant.getCode(),
                user.getCompany() == null ? "" : user.getCompany(),
                roles,
                roleNames,
                permissions,
                user.getLocale() == null || user.getLocale().isBlank() ? DEFAULT_LOCALE : user.getLocale(),
                user.getTimezone() == null || user.getTimezone().isBlank() ? DEFAULT_TIMEZONE : user.getTimezone());
    }

    private AuthTokens issueTokens(SysUser user, SysTenant tenant) {
        List<String> roles = roleMapper.selectCodesByUserId(user.getId());
        AuthPrincipal principal = new AuthPrincipal(user.getId(), user.getUsername(), tenant.getCode(), roles);
        String accessToken = jwtService.createAccessToken(principal);
        String refreshToken = refreshTokenService.issue(user.getId());
        return new AuthTokens(
                accessToken,
                jwtService.accessTtlSeconds(),
                refreshToken,
                refreshTokenService.refreshTtlSeconds());
    }

    private void requireActiveLicense(SysTenant tenant) {
        if (tenant.getLicenseEnd() != null && tenant.getLicenseEnd().isBefore(LocalDate.now())) {
            throw new BusinessException(AuthErrorCodes.TENANT_LICENSE_EXPIRED,
                    "Tenant license has expired");
        }
    }

    private boolean isEnabled(SysUser user) {
        return user.getStatus() != null && user.getStatus() == STATUS_ENABLED;
    }

    private boolean isEnabled(Integer status) {
        return status != null && status == STATUS_ENABLED;
    }
}
