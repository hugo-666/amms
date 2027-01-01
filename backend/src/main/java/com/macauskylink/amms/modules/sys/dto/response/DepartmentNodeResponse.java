package com.macauskylink.amms.modules.sys.dto.response;

import java.util.List;

public record DepartmentNodeResponse(
        Long id,
        Long parentId,
        String name,
        List<DepartmentNodeResponse> children) {
}
