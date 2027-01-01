package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PresetUpdateRequest(
        @NotBlank @Size(max = 128) String name,
        @NotBlank String configJson,
        Integer sort) {
}
