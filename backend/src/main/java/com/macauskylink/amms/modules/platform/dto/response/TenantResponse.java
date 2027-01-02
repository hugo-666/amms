package com.macauskylink.amms.modules.platform.dto.response;

import java.time.LocalDate;

public record TenantResponse(
        Long id,
        String code,
        String name,
        String nameEn,
        LocalDate licenseStart,
        LocalDate licenseEnd,
        String licenseStatus,
        Long daysRemaining,
        String isolation,
        Integer status,
        boolean platform,
        long userCount,
        String createdAt) {
}
