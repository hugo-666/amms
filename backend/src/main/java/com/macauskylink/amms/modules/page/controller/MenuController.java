package com.macauskylink.amms.modules.page.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.page.dto.request.MenuCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.MenuUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.MenuNodeResponse;
import com.macauskylink.amms.modules.page.service.MenuService;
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

/** 菜单下发与 IT 运维权限设置接口。 */
@RestController
@RequestMapping("/api/v1/system/menus")
public class MenuController {

    private final MenuService menuService;

    public MenuController(MenuService menuService) {
        this.menuService = menuService;
    }

    /** Current user's visible menu tree, filtered by permission codes. */
    @GetMapping
    public ApiResponse<List<MenuNodeResponse>> tree(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(menuService.tree(principal));
    }

    /** Full management tree including restricted nodes (IT operations only). */
    @GetMapping("/all")
    @PreAuthorize("hasAuthority('system:menu:update')")
    public ApiResponse<List<MenuNodeResponse>> all(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(menuService.all(principal));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('system:menu:create')")
    public ApiResponse<MenuNodeResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody MenuCreateRequest request) {
        return ApiResponse.ok(menuService.create(principal, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('system:menu:update')")
    public ApiResponse<MenuNodeResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody MenuUpdateRequest request) {
        return ApiResponse.ok(menuService.update(principal, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('system:menu:delete')")
    public ApiResponse<Void> delete(@AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        menuService.delete(principal, id);
        return ApiResponse.ok();
    }
}
