package com.macauskylink.amms.modules.sys.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.sys.dto.request.RoleCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.RoleUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.PermissionResponse;
import com.macauskylink.amms.modules.sys.dto.response.PermissionTreeNode;
import com.macauskylink.amms.modules.sys.dto.response.RoleResponse;
import com.macauskylink.amms.modules.sys.service.RoleService;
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

/**
 * 角色管理接口：查询、创建、更新、删除；每个操作都需要对应的权限码（JWT 过滤器按库实时加载）。
 */
@RestController
@RequestMapping("/api/v1/system/roles")
public class RoleController {

    private final RoleService roleService;

    public RoleController(RoleService roleService) {
        this.roleService = roleService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('system:role:list')")
    public ApiResponse<List<RoleResponse>> list(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(roleService.listRoles(principal));
    }

    @GetMapping("/permissions")
    @PreAuthorize("hasAnyAuthority('system:role:list', 'system:permission:list')")
    public ApiResponse<List<PermissionResponse>> permissions(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(roleService.listPermissions(principal));
    }

    @GetMapping("/permission-tree")
    @PreAuthorize("hasAnyAuthority('system:role:list', 'system:permission:list')")
    public ApiResponse<List<PermissionTreeNode>> permissionTree(@AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(roleService.listPermissionTree(principal));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('system:role:create')")
    public ApiResponse<RoleResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody RoleCreateRequest request) {
        return ApiResponse.ok(roleService.createRole(principal, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('system:role:update')")
    public ApiResponse<RoleResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody RoleUpdateRequest request) {
        return ApiResponse.ok(roleService.updateRole(principal, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('system:role:delete')")
    public ApiResponse<Void> delete(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        roleService.deleteRole(principal, id);
        return ApiResponse.ok();
    }
}
