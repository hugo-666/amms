package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record TenantUpdateRequest(
        @NotBlank @Size(max = 128) String name,
        Integer status) {
}
