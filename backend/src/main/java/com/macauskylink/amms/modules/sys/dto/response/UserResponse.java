package com.macauskylink.amms.modules.sys.dto.response;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record UserResponse(
        Long id,
        String username,
        String nickname,
        String englishName,
        String employeeNo,
        String userType,
        String email,
        String phone,
        LocalDate accountValidUntil,
        Integer accountExpired,
        Integer accountLocked,
        String gender,
        Integer status,
        Long departmentId,
        String departmentName,
        String remark,
        List<String> roleCodes,
        String updatedBy,
        LocalDateTime updatedAt,
        LocalDateTime createdAt) {
}
