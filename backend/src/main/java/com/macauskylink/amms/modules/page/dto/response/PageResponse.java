package com.macauskylink.amms.modules.page.dto.response;

public record PageResponse(
        Long id,
        String code,
        String name,
        String renderMode,
        String layoutJson,
        Integer version,
        String status,
        String publishedLayoutJson,
        Integer publishedVersion,
        String permission,
        Long menuId,
        Boolean builtin,
        String source) {
}
