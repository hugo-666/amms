package com.macauskylink.amms.modules.platform.service;

import com.macauskylink.amms.modules.platform.dto.request.ProvisionInitializeRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantCreateRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantUpdateRequest;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningResult;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningStatusResponse;
import com.macauskylink.amms.modules.platform.dto.response.TenantResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface PlatformService {

    List<TenantResponse> listTenants(AuthPrincipal principal);

    TenantResponse createTenant(AuthPrincipal principal, TenantCreateRequest request);

    TenantResponse updateTenant(AuthPrincipal principal, Long id, TenantUpdateRequest request);

    void deleteTenant(AuthPrincipal principal, Long id);

    ProvisioningStatusResponse provisioningStatus(AuthPrincipal principal, Long tenantId);

    ProvisioningResult initialize(AuthPrincipal principal, ProvisionInitializeRequest request);
}
