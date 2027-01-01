package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MenuUpdateRequest(
        @NotBlank @Size(max = 128) String name,
        Long parentId,
        @Size(max = 64) String icon,
        @Size(max = 64) String i18nKey,
        @Size(max = 255) String path,
        @Size(max = 64) String module,
        @Size(max = 128) String permission,
        @Size(max = 255) String keywords,
        Integer sort,
        Integer visible) {
}
