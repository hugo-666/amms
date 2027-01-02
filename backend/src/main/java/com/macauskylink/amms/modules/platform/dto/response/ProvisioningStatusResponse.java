package com.macauskylink.amms.modules.platform.dto.response;

public record ProvisioningStatusResponse(
        Long tenantId,
        String tenantCode,
        String tenantName,
        boolean initialized,
        long menuCount,
        long pageCount,
        long roleCount,
        long userCount,
        String adminUsername) {
}
