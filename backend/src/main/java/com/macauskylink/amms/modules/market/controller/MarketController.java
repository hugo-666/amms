package com.macauskylink.amms.modules.market.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.market.dto.request.ComponentSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.ModuleSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.SubscriptionRequest;
import com.macauskylink.amms.modules.market.dto.response.ComponentResponse;
import com.macauskylink.amms.modules.market.dto.response.ModuleResponse;
import com.macauskylink.amms.modules.market.service.MarketService;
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
import org.springframework.web.bind.annotation.RestController;

/** 模块中心：目录浏览、构建台（IT 运维）与订阅启用。 */
@RestController
@RequestMapping("/api/v1/market")
public class MarketController {

    private final MarketService marketService;

    public MarketController(MarketService marketService) {
        this.marketService = marketService;
    }

    @GetMapping("/modules")
    @PreAuthorize("hasAnyAuthority('market:moduhub:list', 'market:module:manage')")
    public ApiResponse<List<ModuleResponse>> list(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(marketService.listModules(principal));
    }

    @PostMapping("/modules")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<ModuleResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody ModuleSaveRequest request) {
        return ApiResponse.ok(marketService.createModule(principal, request));
    }

    @PutMapping("/modules/{id}")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<ModuleResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody ModuleSaveRequest request) {
        return ApiResponse.ok(marketService.updateModule(principal, id, request));
    }

    @PostMapping("/modules/{id}/publish")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<ModuleResponse> publish(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        return ApiResponse.ok(marketService.publishModule(principal, id));
    }

    @DeleteMapping("/modules/{id}")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<Void> deleteModule(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        marketService.deleteModule(principal, id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/modules/{id}/components")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<ComponentResponse> createComponent(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody ComponentSaveRequest request) {
        return ApiResponse.ok(marketService.createComponent(principal, id, request));
    }

    @PutMapping("/components/{id}")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<ComponentResponse> updateComponent(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id,
            @Valid @RequestBody ComponentSaveRequest request) {
        return ApiResponse.ok(marketService.updateComponent(principal, id, request));
    }

    @DeleteMapping("/components/{id}")
    @PreAuthorize("hasAuthority('market:module:manage')")
    public ApiResponse<Void> deleteComponent(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        marketService.deleteComponent(principal, id);
        return ApiResponse.ok(null);
    }

    @PostMapping("/subscriptions")
    @PreAuthorize("hasAuthority('market:module:subscribe')")
    public ApiResponse<Void> subscribe(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody SubscriptionRequest request) {
        marketService.subscribe(principal, request);
        return ApiResponse.ok(null);
    }

    @DeleteMapping("/subscriptions/{moduleId}")
    @PreAuthorize("hasAuthority('market:module:subscribe')")
    public ApiResponse<Void> unsubscribe(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long moduleId) {
        marketService.unsubscribe(principal, moduleId);
        return ApiResponse.ok(null);
    }
}
