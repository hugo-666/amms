package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 保存页面草稿布局；仅保存草稿，不影响已发布版本。 */
public record PageSaveRequest(
        @NotBlank String layoutJson,
        @Size(max = 255) String changeNote) {
}
