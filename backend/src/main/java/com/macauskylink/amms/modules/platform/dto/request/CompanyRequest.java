package com.macauskylink.amms.modules.platform.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        Long parentId,
        @NotBlank @Size(max = 64) @Pattern(regexp = "^[a-z][a-z0-9_-]{1,63}$") String code,
        @NotBlank @Size(max = 128) String name,
        @Size(max = 128) String nameEn,
        @NotBlank @Pattern(regexp = "^(headquarters|subsidiary|branch)$") String companyType,
        Integer status,
        Integer sort) {
}
