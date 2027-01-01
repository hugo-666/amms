package com.macauskylink.amms.modules.sys.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.sys.dto.request.UserCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.UserQuery;
import com.macauskylink.amms.modules.sys.dto.request.UserUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.DepartmentNodeResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserPageResponse;
import com.macauskylink.amms.modules.sys.dto.response.UserResponse;
import com.macauskylink.amms.modules.sys.service.UserService;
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

/**
 * 用户管理接口：分页查询 + 部门树 + 创建/更新/删除。
 * 读取需要 system:user:list，写操作分别需要 system:user:create / update / delete。
 */
@RestController
@RequestMapping("/api/v1/system/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    @PreAuthorize("hasAuthority('system:user:list')")
    public ApiResponse<UserPageResponse> page(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) Long userId,
            @RequestParam(required = false) String gender,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) String remark,
            @RequestParam(required = false) String createdFrom,
            @RequestParam(required = false) String createdTo,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(defaultValue = "1") long page,
            @RequestParam(defaultValue = "20") long pageSize) {
        UserQuery query = new UserQuery(
                username, userId, gender, status, remark,
                createdFrom, createdTo, departmentId, page, pageSize);
        return ApiResponse.ok(userService.pageUsers(principal, query));
    }

    @GetMapping("/departments")
    @PreAuthorize("hasAuthority('system:user:list')")
    public ApiResponse<List<DepartmentNodeResponse>> departments(
            @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(userService.departmentTree(principal));
    }

    @PostMapping
    @PreAuthorize("hasAuthority('system:user:create')")
    public ApiResponse<UserResponse> create(
            @AuthenticationPrincipal AuthPrincipal principal, @Valid @RequestBody UserCreateRequest request) {
        return ApiResponse.ok(userService.createUser(principal, request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('system:user:update')")
    public ApiResponse<UserResponse> update(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequest request) {
        return ApiResponse.ok(userService.updateUser(principal, id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('system:user:delete')")
    public ApiResponse<Void> delete(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable Long id) {
        userService.deleteUser(principal, id);
        return ApiResponse.ok();
    }
}
