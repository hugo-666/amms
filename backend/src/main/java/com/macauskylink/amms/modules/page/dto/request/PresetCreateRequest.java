package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PresetCreateRequest(
        @NotBlank @Size(max = 32) String pluginKey,
        @NotBlank @Size(max = 128) String name,
        @NotBlank String configJson,
        Integer sort) {
}
