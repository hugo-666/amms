package com.macauskylink.amms.modules.market.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModuleSaveRequest(
        @NotBlank @Size(max = 64) String code,
        @NotBlank @Size(max = 128) String name,
        @Size(max = 512) String description,
        @Size(max = 64) String icon,
        @Size(max = 64) String category) {
}
