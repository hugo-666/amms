package com.macauskylink.amms.modules.sys.dto.response;

import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
        Long id,
        String username,
        String nickname,
        String gender,
        Integer status,
        Long departmentId,
        String departmentName,
        String remark,
        List<String> roleCodes,
        LocalDateTime createdAt) {
}
