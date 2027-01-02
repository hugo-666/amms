package com.macauskylink.amms.modules.platform.dto.response;

public record ProvisioningResult(
        Long tenantId,
        String tenantCode,
        boolean initialized,
        int menusCreated,
        int pagesCreated,
        int rolesCreated,
        boolean adminCreated,
        String adminUsername) {
}
