package com.macauskylink.amms.modules.market.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ComponentSaveRequest(
        @NotBlank @Size(max = 64) String code,
        @NotBlank @Size(max = 128) String name,
        @NotBlank @Size(max = 64) String pageCode,
        @Size(max = 64) String icon,
        @Size(max = 128) String permission,
        @NotBlank String layoutJson,
        Integer sort) {
}
