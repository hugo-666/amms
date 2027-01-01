package com.macauskylink.amms.modules.page.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.page.dto.request.PresetCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.PresetUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.PresetResponse;
import com.macauskylink.amms.modules.page.service.PresetService;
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

/** 常用插件预设库：IT 运维统一维护。 */
@RestController
@RequestMapping("/api/v1/widget/presets")
public class PresetController {

    private final PresetService presetService;

    public PresetController(PresetService presetService) {
        this.presetService = presetService;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('system:page:design', 'widget:preset:manage')")
    public ApiResponse<List<PresetResponse>> list(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(required = false) String pluginKey) {
        return ApiResponse.ok(presetService.list(principal, pluginKey));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('widget:preset:manage')")
    public ApiResponse<PresetResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody PresetCreateRequest request) {
        return ApiResponse.ok(presetService.create(principal, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('widget:preset:manage')")
    public ApiResponse<PresetResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody PresetUpdateRequest request) {
        return ApiResponse.ok(presetService.update(principal, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('widget:preset:manage')")
    public ApiResponse<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        presetService.delete(principal, id);
        return ApiResponse.ok();
    }
}
