package com.macauskylink.amms.modules.page.dto.response;

import java.time.LocalDateTime;

public record PageVersionResponse(
        Long id,
        Long pageId,
        Integer version,
        String layoutJson,
        String status,
        String operator,
        String changeNote,
        LocalDateTime createdAt) {
}
