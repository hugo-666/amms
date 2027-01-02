package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record TenantCreateRequest(
        @NotBlank @Size(max = 64) @Pattern(regexp = "^[a-z][a-z0-9-]{1,63}$") String code,
        @NotBlank @Size(max = 128) String name,
        @Size(max = 128) String nameEn,
        LocalDate licenseStart,
        LocalDate licenseEnd,
        Integer status) {
}
