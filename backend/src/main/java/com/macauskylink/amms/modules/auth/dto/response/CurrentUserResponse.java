package com.macauskylink.amms.modules.auth.dto.response;

import java.util.List;
import java.util.Map;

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
        /** 角色码 -> 角色名称，供前端角色切换器显示真实角色名 */
        Map<String, String> roleNames,
        List<String> permissions,
        String locale,
        String timezone) {
}
