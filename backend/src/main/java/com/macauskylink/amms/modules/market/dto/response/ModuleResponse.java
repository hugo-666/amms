package com.macauskylink.amms.modules.market.dto.response;

import java.util.List;

public record ModuleResponse(
        Long id,
        String code,
        String name,
        String description,
        String icon,
        String category,
        Integer version,
        String status,
        boolean subscribed,
        List<Long> selectedComponentIds,
        List<ComponentResponse> components) {
}
