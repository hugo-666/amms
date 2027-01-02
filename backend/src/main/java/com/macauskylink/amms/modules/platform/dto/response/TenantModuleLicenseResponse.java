package com.macauskylink.amms.modules.platform.dto.response;

import java.time.LocalDate;

public record TenantModuleLicenseResponse(
        Long moduleId,
        String moduleCode,
        String moduleName,
        LocalDate startsOn,
        LocalDate endsOn,
        String status,
        String licenseStatus,
        Long daysRemaining) {
}
