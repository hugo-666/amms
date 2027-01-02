package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** 平台侧授予/调整租户模块授权与有效期。 */
public record TenantModuleLicenseRequest(
        @NotNull LocalDate startsOn,
        LocalDate endsOn,
        boolean active) {
}
