package com.macauskylink.amms.modules.platform.dto.response;

public record TenantResponse(
        Long id,
        String code,
        String name,
        Integer status,
        boolean platform,
        long userCount,
        String createdAt) {
}
