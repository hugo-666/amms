package com.macauskylink.amms.modules.platform.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.platform.PlatformErrorCodes;
import com.macauskylink.amms.modules.platform.dto.request.ProvisionInitializeRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantCreateRequest;
import com.macauskylink.amms.modules.platform.dto.request.TenantUpdateRequest;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningResult;
import com.macauskylink.amms.modules.platform.dto.response.ProvisioningStatusResponse;
import com.macauskylink.amms.modules.platform.dto.response.TenantResponse;
import com.macauskylink.amms.modules.platform.service.PlatformService;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.mapper.SysUserMapper;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 平台管理（Platform Console）：仅平台租户可调用，负责租户目录维护与租户初始化。
 * 初始化从基线租户复制内置 M/C/F 菜单、页面、角色授权，并创建租户管理员账号。
 */
@Service
public class PlatformServiceImpl implements PlatformService {

    private static final String PLATFORM_CODE = "platform";
    private static final String ADMIN_ROLE_CODE = "admin";
    private static final int STATUS_ENABLED = 1;
    private static final int BUILTIN_FLAG = 1;

    private final SysTenantMapper tenantMapper;
    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysMenuMapper menuMapper;
    private final SysPageMapper pageMapper;
    private final PasswordEncoder passwordEncoder;

    public PlatformServiceImpl(SysTenantMapper tenantMapper, SysUserMapper userMapper,
            SysRoleMapper roleMapper, SysMenuMapper menuMapper, SysPageMapper pageMapper,
            PasswordEncoder passwordEncoder) {
        this.tenantMapper = tenantMapper;
        this.userMapper = userMapper;
        this.roleMapper = roleMapper;
        this.menuMapper = menuMapper;
        this.pageMapper = pageMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public List<TenantResponse> listTenants(AuthPrincipal principal) {
        requirePlatform(principal);
        return tenantMapper.selectList(Wrappers.<SysTenant>lambdaQuery()
                        .orderByAsc(SysTenant::getId))
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public TenantResponse createTenant(AuthPrincipal principal, TenantCreateRequest request) {
        requirePlatform(principal);
        String code = request.code().trim();
        String name = request.name().trim();
        int status = request.status() == null ? STATUS_ENABLED : request.status();
        if (status != 0 && status != 1) {
            throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION, "Invalid tenant status");
        }
        SysTenant existing = tenantMapper.selectAnyByCode(code);
        if (existing != null && isEnabled(existing.getDeleted())) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_CODE_EXISTS, "Tenant code already exists");
        }
        Long id;
        if (existing != null) {
            tenantMapper.restore(existing.getId(), name, status);
            id = existing.getId();
        } else {
            SysTenant tenant = new SysTenant();
            tenant.setCode(code);
            tenant.setName(name);
            tenant.setStatus(status);
            tenantMapper.insert(tenant);
            id = tenant.getId();
        }
        return toResponse(tenantMapper.selectById(id));
    }

    @Override
    @Transactional
    public TenantResponse updateTenant(AuthPrincipal principal, Long id, TenantUpdateRequest request) {
        requirePlatform(principal);
        SysTenant tenant = loadTenant(id);
        if (PLATFORM_CODE.equals(tenant.getCode())) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_PLATFORM_PROTECTED,
                    "Platform tenant cannot be modified");
        }
        tenant.setName(request.name().trim());
        if (request.status() != null) {
            if (request.status() != 0 && request.status() != 1) {
                throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION, "Invalid tenant status");
            }
            tenant.setStatus(request.status());
        }
        tenantMapper.updateById(tenant);
        return toResponse(tenantMapper.selectById(id));
    }

    @Override
    @Transactional
    public void deleteTenant(AuthPrincipal principal, Long id) {
        requirePlatform(principal);
        SysTenant tenant = loadTenant(id);
        if (PLATFORM_CODE.equals(tenant.getCode())) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_PLATFORM_PROTECTED,
                    "Platform tenant cannot be deleted");
        }
        if (userMapper.selectCount(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, id)) > 0) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_HAS_USERS,
                    "Tenant still has users; remove them before deletion");
        }
        tenantMapper.deleteById(id);
    }

    @Override
    public ProvisioningStatusResponse provisioningStatus(AuthPrincipal principal, Long tenantId) {
        requirePlatform(principal);
        SysTenant tenant = loadTenant(tenantId);
        long menus = menuMapper.selectCount(Wrappers.<SysMenu>lambdaQuery()
                .eq(SysMenu::getTenantId, tenantId));
        long pages = pageMapper.selectCount(Wrappers.<SysPage>lambdaQuery()
                .eq(SysPage::getTenantId, tenantId));
        long roles = roleMapper.selectCount(Wrappers.<SysRole>lambdaQuery()
                .eq(SysRole::getTenantId, tenantId));
        long users = userMapper.selectCount(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, tenantId));
        SysUser admin = findAdminUser(tenantId);
        boolean initialized = menus > 0 && roles > 0 && admin != null;
        return new ProvisioningStatusResponse(tenantId, tenant.getCode(), tenant.getName(),
                initialized, menus, pages, roles, users, admin == null ? null : admin.getUsername());
    }

    @Override
    @Transactional
    public ProvisioningResult initialize(AuthPrincipal principal, ProvisionInitializeRequest request) {
        requirePlatform(principal);
        SysTenant target = loadTenant(request.tenantId());
        if (PLATFORM_CODE.equals(target.getCode())
                || target.getStatus() == null || target.getStatus() != STATUS_ENABLED) {
            throw BusinessException.conflict(PlatformErrorCodes.INVALID_INITIALIZATION,
                    "Target tenant cannot be initialized");
        }
        SysTenant baseline = tenantMapper.selectList(Wrappers.<SysTenant>lambdaQuery()
                        .ne(SysTenant::getCode, PLATFORM_CODE)
                        .eq(SysTenant::getStatus, STATUS_ENABLED)
                        .orderByAsc(SysTenant::getId))
                .stream()
                .findFirst()
                .orElseThrow(() -> BusinessException.notFound(PlatformErrorCodes.BASELINE_NOT_FOUND,
                        "Baseline tenant is unavailable"));
        Long baselineId = baseline.getId();
        Long targetId = target.getId();
        String operator = principal.username();

        Map<Long, Long> menuIdMap = new HashMap<>();
        int menusCreated = 0;
        List<SysMenu> baselineMenus = menuMapper.selectList(Wrappers.<SysMenu>lambdaQuery()
                .eq(SysMenu::getTenantId, baselineId)
                .orderByAsc(SysMenu::getId));
        for (SysMenu source : baselineMenus) {
            Long parentId = source.getParentId() == null ? null : menuIdMap.get(source.getParentId());
            SysMenu existing = menuMapper.selectAnyByCode(targetId, source.getCode());
            if (existing != null && isEnabled(existing.getDeleted())) {
                menuIdMap.put(source.getId(), existing.getId());
                continue;
            }
            SysMenu copy = new SysMenu();
            copy.setTenantId(targetId);
            copy.setParentId(parentId);
            copy.setCode(source.getCode());
            copy.setName(source.getName());
            copy.setI18nKey(source.getI18nKey());
            copy.setIcon(source.getIcon());
            copy.setPath(source.getPath());
            copy.setComponent(source.getComponent());
            copy.setModule(source.getModule());
            copy.setMenuType(source.getMenuType());
            copy.setPermission(source.getPermission());
            copy.setKeywords(source.getKeywords());
            copy.setSort(source.getSort());
            copy.setVisible(source.getVisible());
            copy.setBuiltin(BUILTIN_FLAG);
            copy.setSource(source.getSource());
            copy.setSourceId(source.getSourceId());
            copy.setCreatedBy(operator);
            copy.setUpdatedBy(operator);
            if (existing != null) {
                menuMapper.restoreBuiltin(existing.getId(), parentId, copy.getName(), copy.getIcon(),
                        copy.getI18nKey(), copy.getPath(), copy.getModule(), copy.getMenuType(),
                        copy.getPermission(), copy.getKeywords(), copy.getSort(), copy.getVisible(),
                        null, operator);
                menuIdMap.put(source.getId(), existing.getId());
            } else {
                menuMapper.insert(copy);
                menuIdMap.put(source.getId(), copy.getId());
            }
            menusCreated++;
        }

        int pagesCreated = 0;
        List<SysPage> baselinePages = pageMapper.selectList(Wrappers.<SysPage>lambdaQuery()
                .eq(SysPage::getTenantId, baselineId)
                .orderByAsc(SysPage::getId));
        for (SysPage source : baselinePages) {
            SysPage existing = pageMapper.selectAnyByCode(targetId, source.getCode());
            if (existing != null && isEnabled(existing.getDeleted())) continue;
            Long menuId = source.getMenuId() == null ? null : menuIdMap.get(source.getMenuId());
            SysPage copy = new SysPage();
            copy.setTenantId(targetId);
            copy.setCode(source.getCode());
            copy.setName(source.getName());
            copy.setRenderMode(source.getRenderMode());
            copy.setLayoutJson(source.getLayoutJson());
            copy.setVersion(source.getVersion());
            copy.setStatus(source.getStatus());
            copy.setPublishedLayoutJson(source.getPublishedLayoutJson());
            copy.setPublishedVersion(source.getPublishedVersion());
            copy.setPermission(source.getPermission());
            copy.setMenuId(menuId);
            copy.setBuiltin(source.getBuiltin());
            copy.setSource(source.getSource());
            copy.setSourceId(source.getSourceId());
            copy.setModuleId(source.getModuleId());
            copy.setCreatedBy(operator);
            copy.setUpdatedBy(operator);
            if (existing != null) {
                pageMapper.restoreBuiltin(existing.getId(), copy.getName(), copy.getRenderMode(),
                        copy.getVersion(), copy.getStatus(), copy.getPublishedVersion(),
                        copy.getPermission(), menuId, operator);
                copy.setId(existing.getId());
            } else {
                pageMapper.insert(copy);
            }
            if (menuId != null && copy.getId() != null) {
                SysMenu menu = menuMapper.selectById(menuId);
                if (menu != null) {
                    menu.setPageId(copy.getId());
                    menuMapper.updateById(menu);
                }
            }
            pagesCreated++;
        }

        int rolesCreated = 0;
        List<SysRole> baselineRoles = roleMapper.selectList(Wrappers.<SysRole>lambdaQuery()
                .eq(SysRole::getTenantId, baselineId)
                .orderByAsc(SysRole::getId));
        Map<String, Long> roleIdMap = new HashMap<>();
        for (SysRole source : baselineRoles) {
            SysRole existing = roleMapper.selectAnyByCode(targetId, source.getCode());
            Long roleId;
            if (existing != null && isEnabled(existing.getDeleted())) {
                roleId = existing.getId();
            } else if (existing != null) {
                roleMapper.restoreBuiltin(existing.getId(), source.getName(), operator);
                roleId = existing.getId();
            } else {
                SysRole copy = new SysRole();
                copy.setTenantId(targetId);
                copy.setCode(source.getCode());
                copy.setName(source.getName());
                copy.setBuiltin(BUILTIN_FLAG);
                copy.setCreatedBy(operator);
                copy.setUpdatedBy(operator);
                roleMapper.insert(copy);
                roleId = copy.getId();
                rolesCreated++;
            }
            roleIdMap.put(source.getCode(), roleId);
            roleMapper.deleteRoleMenus(roleId);
            for (Long baselineMenuId : roleMapper.selectMenuIdsByRoleId(source.getId())) {
                Long mapped = menuIdMap.get(baselineMenuId);
                if (mapped != null) roleMapper.insertRoleMenu(roleId, mapped);
            }
        }

        String username = request.adminUsername().trim();
        String nickname = request.adminNickname().trim();
        String hash = passwordEncoder.encode(request.adminPassword());
        SysUser admin = findAdminUser(targetId);
        boolean adminCreated = admin == null;
        Long adminId;
        if (admin == null) {
            SysUser user = new SysUser();
            user.setTenantId(targetId);
            user.setUsername(username);
            user.setPasswordHash(hash);
            user.setNickname(nickname);
            user.setCompany(target.getName());
            user.setLocale("en-US");
            user.setTimezone("Asia/Macau");
            user.setStatus(STATUS_ENABLED);
            user.setCreatedBy(operator);
            user.setUpdatedBy(operator);
            userMapper.insert(user);
            adminId = user.getId();
        } else {
            admin.setPasswordHash(hash);
            admin.setNickname(nickname);
            admin.setStatus(STATUS_ENABLED);
            admin.setUpdatedBy(operator);
            userMapper.updateById(admin);
            adminId = admin.getId();
        }
        userMapper.deleteUserRoles(adminId);
        Long adminRoleId = roleIdMap.get(ADMIN_ROLE_CODE);
        if (adminRoleId != null) userMapper.insertUserRole(adminId, adminRoleId);

        return new ProvisioningResult(targetId, target.getCode(), true,
                menusCreated, pagesCreated, rolesCreated, adminCreated, username);
    }

    private void requirePlatform(AuthPrincipal principal) {
        if (principal == null || !PLATFORM_CODE.equals(principal.tenantId())) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID,
                    "Platform console access is required");
        }
    }

    private SysTenant loadTenant(Long id) {
        SysTenant tenant = tenantMapper.selectById(id);
        if (tenant == null) {
            throw BusinessException.notFound(PlatformErrorCodes.TENANT_NOT_FOUND, "Tenant not found");
        }
        return tenant;
    }

    private SysUser findAdminUser(Long tenantId) {
        return userMapper.selectList(Wrappers.<SysUser>lambdaQuery()
                        .eq(SysUser::getTenantId, tenantId)
                        .orderByAsc(SysUser::getId))
                .stream()
                .filter(user -> hasRole(user.getId(), ADMIN_ROLE_CODE))
                .findFirst()
                .orElse(null);
    }

    private boolean hasRole(Long userId, String roleCode) {
        return roleMapper.selectCodesByUserId(userId).contains(roleCode);
    }

    private TenantResponse toResponse(SysTenant tenant) {
        long userCount = userMapper.selectCount(Wrappers.<SysUser>lambdaQuery()
                .eq(SysUser::getTenantId, tenant.getId()));
        return new TenantResponse(tenant.getId(), tenant.getCode(), tenant.getName(), tenant.getStatus(),
                PLATFORM_CODE.equals(tenant.getCode()), userCount,
                tenant.getCreatedAt() == null ? null : tenant.getCreatedAt().toString());
    }

    private boolean isEnabled(Integer deleted) {
        return deleted == null || deleted == 0;
    }
}
