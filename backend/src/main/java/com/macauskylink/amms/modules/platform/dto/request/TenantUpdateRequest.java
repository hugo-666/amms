package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TenantUpdateRequest(
        @NotBlank @Size(max = 128) String name,
        @Size(max = 128) String nameEn,
        LocalDate licenseStart,
        LocalDate licenseEnd,
        Integer status) {
}
