package com.macauskylink.amms.modules.platform.controller;

import com.macauskylink.amms.common.api.ApiResponse;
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
import com.macauskylink.amms.modules.platform.service.PlatformService;
import com.macauskylink.amms.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 平台管理（控制面）接口：租户目录与租户初始化，全部要求平台权限码。 */
@RestController
@RequestMapping("/api/v1/platform")
public class PlatformController {

    private final PlatformService platformService;

    public PlatformController(PlatformService platformService) {
        this.platformService = platformService;
    }

    @GetMapping("/tenants")
    @PreAuthorize("hasAuthority('platform:tenant:list')")
    public ApiResponse<List<TenantResponse>> tenants(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(platformService.listTenants(principal));
    }

    @PostMapping("/tenants")
    @PreAuthorize("hasAuthority('platform:tenant:create')")
    public ApiResponse<TenantResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody TenantCreateRequest request) {
        return ApiResponse.ok(platformService.createTenant(principal, request));
    }

    @PutMapping("/tenants/{id}")
    @PreAuthorize("hasAuthority('platform:tenant:update')")
    public ApiResponse<TenantResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody TenantUpdateRequest request) {
        return ApiResponse.ok(platformService.updateTenant(principal, id, request));
    }

    @DeleteMapping("/tenants/{id}")
    @PreAuthorize("hasAuthority('platform:tenant:delete')")
    public ApiResponse<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        platformService.deleteTenant(principal, id);
        return ApiResponse.ok();
    }

    @GetMapping("/provisioning/status")
    @PreAuthorize("hasAuthority('platform:provisioning:manage')")
    public ApiResponse<ProvisioningStatusResponse> status(
            @AuthenticationPrincipal AuthPrincipal principal, @RequestParam Long tenantId) {
        return ApiResponse.ok(platformService.provisioningStatus(principal, tenantId));
    }

    @PostMapping("/provisioning/initialize")
    @PreAuthorize("hasAuthority('platform:provisioning:execute')")
    public ApiResponse<ProvisioningResult> initialize(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody ProvisionInitializeRequest request) {
        return ApiResponse.ok(platformService.initialize(principal, request));
    }

    @GetMapping("/tenants/{tenantId}/licenses")
    @PreAuthorize("hasAuthority('platform:license:list')")
    public ApiResponse<List<TenantModuleLicenseResponse>> licenses(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long tenantId) {
        return ApiResponse.ok(platformService.listModuleLicenses(principal, tenantId));
    }

    @PutMapping("/tenants/{tenantId}/licenses/{moduleId}")
    @PreAuthorize("hasAuthority('platform:license:manage')")
    public ApiResponse<TenantModuleLicenseResponse> updateLicense(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long tenantId,
            @PathVariable Long moduleId, @Valid @RequestBody TenantModuleLicenseRequest request) {
        return ApiResponse.ok(platformService.upsertModuleLicense(principal, tenantId, moduleId, request));
    }

    @GetMapping("/tenants/{tenantId}/companies")
    @PreAuthorize("hasAuthority('platform:company:list')")
    public ApiResponse<List<CompanyResponse>> companies(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long tenantId) {
        return ApiResponse.ok(platformService.listCompanies(principal, tenantId));
    }

    @PostMapping("/tenants/{tenantId}/companies")
    @PreAuthorize("hasAuthority('platform:company:create')")
    public ApiResponse<CompanyResponse> createCompany(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long tenantId,
            @Valid @RequestBody CompanyRequest request) {
        return ApiResponse.ok(platformService.createCompany(principal, tenantId, request));
    }

    @PutMapping("/companies/{id}")
    @PreAuthorize("hasAuthority('platform:company:update')")
    public ApiResponse<CompanyResponse> updateCompany(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody CompanyRequest request) {
        return ApiResponse.ok(platformService.updateCompany(principal, id, request));
    }

    @DeleteMapping("/companies/{id}")
    @PreAuthorize("hasAuthority('platform:company:delete')")
    public ApiResponse<Void> deleteCompany(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        platformService.deleteCompany(principal, id);
        return ApiResponse.ok();
    }
}
