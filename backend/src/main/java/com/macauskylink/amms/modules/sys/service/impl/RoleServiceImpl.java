package com.macauskylink.amms.modules.sys.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.sys.SysErrorCodes;
import com.macauskylink.amms.modules.sys.dto.request.RoleCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.RoleUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.PermissionResponse;
import com.macauskylink.amms.modules.sys.dto.response.RoleResponse;
import com.macauskylink.amms.modules.sys.entity.SysPermission;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.mapper.SysPermissionMapper;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.service.RoleService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * 角色管理：按租户隔离；角色码不可修改；内置角色（admin）不可修改/删除；
 * 仍被用户绑定的角色不可删除。权限变更后 JWT 过滤器每请求实时查库，下一次请求即生效。
 */
@Service
public class RoleServiceImpl implements RoleService {

    private static final int STATUS_ENABLED = 1;
    private static final int BUILTIN_FLAG = 1;

    private final SysRoleMapper roleMapper;
    private final SysPermissionMapper permissionMapper;
    private final SysTenantMapper tenantMapper;

    public RoleServiceImpl(
            SysRoleMapper roleMapper, SysPermissionMapper permissionMapper, SysTenantMapper tenantMapper) {
        this.roleMapper = roleMapper;
        this.permissionMapper = permissionMapper;
        this.tenantMapper = tenantMapper;
    }

    @Override
    public List<RoleResponse> listRoles(AuthPrincipal principal) {
        Long tenantId = resolveTenantId(principal);
        return roleMapper
                .selectList(Wrappers.<SysRole>lambdaQuery()
                        .eq(SysRole::getTenantId, tenantId)
                        .orderByAsc(SysRole::getId))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    public List<PermissionResponse> listPermissions() {
        return permissionMapper
                .selectList(Wrappers.<SysPermission>lambdaQuery().orderByAsc(SysPermission::getId))
                .stream()
                .map(permission -> new PermissionResponse(
                        permission.getId(), permission.getCode(), permission.getName()))
                .toList();
    }

    @Override
    public RoleResponse createRole(AuthPrincipal principal, RoleCreateRequest request) {
        Long tenantId = resolveTenantId(principal);
        String code = request.code().trim();
        String name = request.name().trim();
        List<Long> permissionIds = resolvePermissionIds(request.permissionCodes());

        SysRole existing = roleMapper.selectAnyByCode(tenantId, code);
        Long roleId;
        if (existing != null) {
            // 唯一索引覆盖已逻辑删除的行：同码被删除角色直接恢复复用，避免重复键冲突
            if (existing.getDeleted() == null || existing.getDeleted() == 0) {
                throw BusinessException.conflict(SysErrorCodes.ROLE_CODE_EXISTS, "Role code already exists");
            }
            roleMapper.restore(existing.getId(), name, principal.username());
            roleId = existing.getId();
            roleMapper.deleteRolePermissions(roleId);
        } else {
            SysRole role = new SysRole();
            role.setTenantId(tenantId);
            role.setCode(code);
            role.setName(name);
            role.setBuiltin(0);
            role.setCreatedBy(principal.username());
            role.setUpdatedBy(principal.username());
            roleMapper.insert(role);
            roleId = role.getId();
        }
        replacePermissions(roleId, permissionIds);
        return toResponse(roleMapper.selectById(roleId));
    }

    @Override
    public RoleResponse updateRole(AuthPrincipal principal, Long id, RoleUpdateRequest request) {
        Long tenantId = resolveTenantId(principal);
        SysRole role = loadRole(tenantId, id);
        if (isBuiltin(role)) {
            throw new BusinessException(SysErrorCodes.ROLE_BUILTIN, "Built-in role cannot be modified");
        }
        List<Long> permissionIds = resolvePermissionIds(request.permissionCodes());
        role.setName(request.name().trim());
        role.setUpdatedBy(principal.username());
        roleMapper.updateById(role);
        replacePermissions(role.getId(), permissionIds);
        return toResponse(roleMapper.selectById(role.getId()));
    }

    @Override
    public void deleteRole(AuthPrincipal principal, Long id) {
        Long tenantId = resolveTenantId(principal);
        SysRole role = loadRole(tenantId, id);
        if (isBuiltin(role)) {
            throw new BusinessException(SysErrorCodes.ROLE_BUILTIN, "Built-in role cannot be deleted");
        }
        if (roleMapper.countUsersByRoleId(role.getId()) > 0) {
            throw BusinessException.conflict(SysErrorCodes.ROLE_IN_USE, "Role is assigned to users");
        }
        roleMapper.deleteRolePermissions(role.getId());
        roleMapper.deleteById(role.getId());
    }

    private Long resolveTenantId(AuthPrincipal principal) {
        if (principal == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Unauthorized");
        }
        SysTenant tenant = tenantMapper.selectOne(Wrappers.<SysTenant>lambdaQuery()
                .eq(SysTenant::getCode, principal.tenantId())
                .eq(SysTenant::getStatus, STATUS_ENABLED));
        if (tenant == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Tenant is unavailable");
        }
        return tenant.getId();
    }

    private SysRole loadRole(Long tenantId, Long id) {
        SysRole role = roleMapper.selectOne(Wrappers.<SysRole>lambdaQuery()
                .eq(SysRole::getTenantId, tenantId)
                .eq(SysRole::getId, id));
        if (role == null) {
            throw BusinessException.notFound(SysErrorCodes.ROLE_NOT_FOUND, "Role not found");
        }
        return role;
    }

    private boolean isBuiltin(SysRole role) {
        return role.getBuiltin() != null && role.getBuiltin() == BUILTIN_FLAG;
    }

    private List<Long> resolvePermissionIds(List<String> codes) {
        Set<String> distinct = codes.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(code -> !code.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (distinct.isEmpty()) {
            return List.of();
        }
        List<SysPermission> permissions = permissionMapper.selectList(Wrappers.<SysPermission>lambdaQuery()
                .in(SysPermission::getCode, distinct)
                .orderByAsc(SysPermission::getId));
        if (permissions.size() != distinct.size()) {
            Set<String> found = permissions.stream().map(SysPermission::getCode).collect(Collectors.toSet());
            String missing = distinct.stream().filter(code -> !found.contains(code)).findFirst().orElse("?");
            throw new BusinessException(SysErrorCodes.PERMISSION_NOT_FOUND, "Unknown permission code: " + missing);
        }
        return permissions.stream().map(SysPermission::getId).toList();
    }

    private void replacePermissions(Long roleId, List<Long> permissionIds) {
        roleMapper.deleteRolePermissions(roleId);
        for (Long permissionId : permissionIds) {
            roleMapper.insertRolePermission(roleId, permissionId);
        }
    }

    private RoleResponse toResponse(SysRole role) {
        return new RoleResponse(
                role.getId(),
                role.getCode(),
                role.getName(),
                isBuiltin(role),
                roleMapper.countUsersByRoleId(role.getId()),
                roleMapper.selectPermissionCodesByRoleId(role.getId()));
    }
}
