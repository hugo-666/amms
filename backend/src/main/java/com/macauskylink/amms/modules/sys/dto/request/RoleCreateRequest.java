package com.macauskylink.amms.modules.sys.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

public record RoleCreateRequest(
        @NotBlank
                @Pattern(
                        regexp = "^[a-z][a-z0-9_-]{1,31}$",
                        message = "code must be 2-32 chars of lowercase letters, digits, - or _")
                String code,
        @NotBlank @Size(max = 64) String name,
        @NotNull @Size(max = 200) List<String> permissionCodes) {
}
