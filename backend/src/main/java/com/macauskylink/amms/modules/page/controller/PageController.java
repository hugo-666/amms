package com.macauskylink.amms.modules.page.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.page.dto.request.PagePublishRequest;
import com.macauskylink.amms.modules.page.dto.request.PageSaveRequest;
import com.macauskylink.amms.modules.page.dto.response.PageResponse;
import com.macauskylink.amms.modules.page.dto.response.PageVersionResponse;
import com.macauskylink.amms.modules.page.service.PageService;
import com.macauskylink.amms.security.AuthPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 页面设置（IT 运维）：草稿、发布、版本留痕与回滚。 */
@RestController
@RequestMapping("/api/v1/system/pages")
public class PageController {

    private final PageService pageService;

    public PageController(PageService pageService) {
        this.pageService = pageService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('system:page:design', 'system:page:publish')")
    public ApiResponse<List<PageResponse>> list(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(pageService.list(principal));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('system:page:design', 'system:page:publish')")
    public ApiResponse<PageResponse> get(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        return ApiResponse.ok(pageService.get(principal, id));
    }

    @GetMapping("/{id}/versions")
    @PreAuthorize("hasAnyAuthority('system:page:design', 'system:page:publish')")
    public ApiResponse<List<PageVersionResponse>> versions(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        return ApiResponse.ok(pageService.versions(principal, id));
    }

    @PutMapping("/{id}/draft")
    @PreAuthorize("hasAuthority('system:page:design')")
    public ApiResponse<PageResponse> saveDraft(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody PageSaveRequest request) {
        return ApiResponse.ok(pageService.saveDraft(principal, id, request));
    }

    @PostMapping("/{id}/publish")
    @PreAuthorize("hasAuthority('system:page:publish')")
    public ApiResponse<PageResponse> publish(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @RequestBody(required = false) PagePublishRequest request) {
        return ApiResponse.ok(pageService.publish(principal, id, request));
    }

    @PostMapping("/{id}/rollback/{version}")
    @PreAuthorize("hasAuthority('system:page:publish')")
    public ApiResponse<PageResponse> rollback(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @PathVariable Integer version) {
        return ApiResponse.ok(pageService.rollback(principal, id, version));
    }
}
