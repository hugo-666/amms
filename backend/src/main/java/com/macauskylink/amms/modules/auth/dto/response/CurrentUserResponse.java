package com.macauskylink.amms.modules.auth.dto.response;

import java.util.List;

/**
 * 当前登录用户信息（GET /api/v1/auth/me），字段与前端 types/auth.ts 的 CurrentUser 对齐。
 */
public record CurrentUserResponse(
        String id,
        String username,
        String nickname,
        String tenantId,
        String company,
        List<String> roles,
        List<String> permissions,
        String locale,
        String timezone) {
}
