package com.macauskylink.amms.modules.platform.dto.response;

public record CompanyResponse(
        Long id,
        Long tenantId,
        Long parentId,
        String code,
        String name,
        String nameEn,
        String companyType,
        Integer status,
        Integer sort,
        long userCount,
        String createdAt) {
}
