package com.macauskylink.amms.security;

import java.util.List;

/**
 * 通过 JWT 还原的当前登录主体，作为 SecurityContext 的 principal。
 */
public record AuthPrincipal(Long userId, String username, String tenantId, List<String> roles) {

    public AuthPrincipal {
        roles = roles == null ? List.of() : List.copyOf(roles);
    }
}
