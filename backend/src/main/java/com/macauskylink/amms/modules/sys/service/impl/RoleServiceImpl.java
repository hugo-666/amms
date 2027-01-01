package com.macauskylink.amms.modules.sys.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.sys.SysErrorCodes;
import com.macauskylink.amms.modules.sys.dto.request.RoleCreateRequest;
import com.macauskylink.amms.modules.sys.dto.request.RoleUpdateRequest;
import com.macauskylink.amms.modules.sys.dto.response.PermissionResponse;
import com.macauskylink.amms.modules.sys.dto.response.PermissionTreeNode;
import com.macauskylink.amms.modules.sys.dto.response.RoleResponse;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.service.RoleService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * 角色管理：按租户隔离；角色码不可修改；内置角色（admin）不可修改/删除；
 * 仍被用户绑定的角色不可删除。权限授权存储在 sys_role_menu（M/C/F 资源树节点），
 * 权限变更后 JWT 过滤器每请求实时查库，下一次请求即生效。
 */
@Service
public class RoleServiceImpl implements RoleService {

    private static final int STATUS_ENABLED = 1;
    private static final int BUILTIN_FLAG = 1;

    private final SysRoleMapper roleMapper;
    private final SysMenuMapper menuMapper;
    private final SysTenantMapper tenantMapper;

    public RoleServiceImpl(
            SysRoleMapper roleMapper, SysMenuMapper menuMapper, SysTenantMapper tenantMapper) {
        this.roleMapper = roleMapper;
        this.menuMapper = menuMapper;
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

    /** 平铺权限目录：租户资源树上所有登记了权限码的节点（C 菜单访问权 + F 按钮权）。 */
    @Override
    public List<PermissionResponse> listPermissions(AuthPrincipal principal) {
        return menuMapper.selectPermissionNodes(resolveTenantId(principal))
                .stream()
                .map(menu -> new PermissionResponse(menu.getId(), menu.getPermission(), menu.getName()))
                .toList();
    }

    /** 权限资源树：模块/目录 → 菜单 → 按钮，供角色授权界面按树勾选（含隐藏节点，不做权限过滤）。 */
    @Override
    public List<PermissionTreeNode> listPermissionTree(AuthPrincipal principal) {
        List<SysMenu> menus = menuMapper.selectList(Wrappers.<SysMenu>lambdaQuery()
                .eq(SysMenu::getTenantId, resolveTenantId(principal))
                .orderByAsc(SysMenu::getSort)
                .orderByAsc(SysMenu::getId));
        Map<Long, List<SysMenu>> byParent = new HashMap<>();
        Set<Long> knownIds = menus.stream().map(SysMenu::getId).collect(Collectors.toSet());
        for (SysMenu menu : menus) {
            // 父节点缺失（已删除）时按根节点挂载，避免孤儿丢失
            Long parentKey = menu.getParentId() != null && knownIds.contains(menu.getParentId())
                    ? menu.getParentId() : 0L;
            byParent.computeIfAbsent(parentKey, k -> new ArrayList<>()).add(menu);
        }
        return treeChildren(byParent, 0L);
    }

    private List<PermissionTreeNode> treeChildren(Map<Long, List<SysMenu>> byParent, Long parentId) {
        List<SysMenu> siblings = byParent.get(parentId);
        if (siblings == null || siblings.isEmpty()) return List.of();
        siblings.sort(Comparator.comparing(SysMenu::getSort, Comparator.nullsLast(Integer::compareTo))
                .thenComparing(SysMenu::getId));
        List<PermissionTreeNode> result = new ArrayList<>();
        for (SysMenu menu : siblings) {
            List<PermissionTreeNode> children = treeChildren(byParent, menu.getId());
            result.add(new PermissionTreeNode(menu.getId(), menu.getParentId(), menu.getMenuType(),
                    menu.getCode(), menu.getName(), menu.getI18nKey(), menu.getPermission(),
                    menu.getSort(), isBuiltin(menu), children.isEmpty() ? null : children));
        }
        return result;
    }

    @Override
    public RoleResponse createRole(AuthPrincipal principal, RoleCreateRequest request) {
        Long tenantId = resolveTenantId(principal);
        String code = request.code().trim();
        String name = request.name().trim();
        List<Long> menuIds = resolveMenuIds(tenantId, request.permissionCodes());

        SysRole existing = roleMapper.selectAnyByCode(tenantId, code);
        Long roleId;
        if (existing != null) {
            // 唯一索引覆盖已逻辑删除的行：同码被删除角色直接恢复复用，避免重复键冲突
            if (existing.getDeleted() == null || existing.getDeleted() == 0) {
                throw BusinessException.conflict(SysErrorCodes.ROLE_CODE_EXISTS, "Role code already exists");
            }
            roleMapper.restore(existing.getId(), name, principal.username());
            roleId = existing.getId();
            roleMapper.deleteRoleMenus(roleId);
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
        replaceRoleMenus(roleId, menuIds);
        return toResponse(roleMapper.selectById(roleId));
    }

    @Override
    public RoleResponse updateRole(AuthPrincipal principal, Long id, RoleUpdateRequest request) {
        Long tenantId = resolveTenantId(principal);
        SysRole role = loadRole(tenantId, id);
        if (isBuiltin(role)) {
            throw new BusinessException(SysErrorCodes.ROLE_BUILTIN, "Built-in role cannot be modified");
        }
        List<Long> menuIds = resolveMenuIds(tenantId, request.permissionCodes());
        role.setName(request.name().trim());
        role.setUpdatedBy(principal.username());
        roleMapper.updateById(role);
        replaceRoleMenus(role.getId(), menuIds);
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
        roleMapper.deleteRoleMenus(role.getId());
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

    private boolean isBuiltin(SysMenu menu) {
        return menu.getBuiltin() != null && menu.getBuiltin() == BUILTIN_FLAG;
    }

    /** 权限码 → 资源树节点 ID（C/F）；未知码整体拒绝，避免半写。 */
    private List<Long> resolveMenuIds(Long tenantId, List<String> codes) {
        Set<String> distinct = codes.stream()
                .filter(Objects::nonNull)
                .map(String::trim)
                .filter(code -> !code.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (distinct.isEmpty()) {
            return List.of();
        }
        List<SysMenu> nodes = menuMapper.selectByPermissionCodes(tenantId, distinct);
        Set<String> found = nodes.stream()
                .map(SysMenu::getPermission)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (!found.equals(distinct)) {
            throw new BusinessException(SysErrorCodes.PERMISSION_NOT_FOUND,
                    "Unknown permission code in request");
        }
        return nodes.stream().map(SysMenu::getId).toList();
    }

    private void replaceRoleMenus(Long roleId, List<Long> menuIds) {
        roleMapper.deleteRoleMenus(roleId);
        for (Long menuId : menuIds) {
            roleMapper.insertRoleMenu(roleId, menuId);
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
