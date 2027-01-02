package com.macauskylink.amms.modules.platform.service;

import com.macauskylink.amms.modules.platform.dto.request.CompanyRequest;
import com.macauskylink.amms.modules.platform.dto.request.ProvisionInitializeRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantCreateRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantModuleLicenseRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantUpdateRequest;
import com.macauskylink.amms.modules.platform.dto.response.CompanyResponse;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningResult;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningStatusResponse;
import com.macauskylink.amms.modules.platform.dto.response.TenantModuleLicenseResponse;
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

    List<TenantModuleLicenseResponse> listModuleLicenses(AuthPrincipal principal, Long tenantId);

    TenantModuleLicenseResponse upsertModuleLicense(
            AuthPrincipal principal, Long tenantId, Long moduleId, TenantModuleLicenseRequest request);

    List<CompanyResponse> listCompanies(AuthPrincipal principal, Long tenantId);

    CompanyResponse createCompany(AuthPrincipal principal, Long tenantId, CompanyRequest request);

    CompanyResponse updateCompany(AuthPrincipal principal, Long id, CompanyRequest request);

    void deleteCompany(AuthPrincipal principal, Long id);
}
