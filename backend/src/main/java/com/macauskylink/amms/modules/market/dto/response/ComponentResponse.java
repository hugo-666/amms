package com.macauskylink.amms.modules.market.dto.response;

public record ComponentResponse(
        Long id,
        Long moduleId,
        String code,
        String name,
        String pageCode,
        String icon,
        String permission,
        String layoutJson,
        Integer sort) {
}
