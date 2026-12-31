package com.macauskylink.amms.modules.sys.dto.response;

import java.util.List;

public record RoleResponse(
        Long id,
        String code,
        String name,
        boolean builtin,
        long userCount,
        List<String> permissionCodes) {
}
