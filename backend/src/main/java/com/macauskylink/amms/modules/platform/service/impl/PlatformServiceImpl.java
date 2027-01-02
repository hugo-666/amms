package com.macauskylink.amms.modules.platform.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.market.entity.BizModule;
import com.macauskylink.amms.modules.market.entity.BizModuleComponent;
import com.macauskylink.amms.modules.market.entity.TenantModuleSubscription;
import com.macauskylink.amms.modules.market.mapper.BizModuleComponentMapper;
import com.macauskylink.amms.modules.market.mapper.BizModuleMapper;
import com.macauskylink.amms.modules.market.mapper.TenantModuleSubscriptionMapper;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.platform.PlatformErrorCodes;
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
import com.macauskylink.amms.modules.sys.entity.SysCompany;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import com.macauskylink.amms.modules.sys.mapper.SysCompanyMapper;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.mapper.SysUserMapper;
import com.macauskylink.amms.security.AuthPrincipal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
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
    private static final String ISOLATION = "shared_db_tenant_id";
    private static final int STATUS_ENABLED = 1;
    private static final int BUILTIN_FLAG = 1;
    private static final int EXPIRING_DAYS = 30;

    private final SysTenantMapper tenantMapper;
    private final SysUserMapper userMapper;
    private final SysRoleMapper roleMapper;
    private final SysMenuMapper menuMapper;
    private final SysPageMapper pageMapper;
    private final SysCompanyMapper companyMapper;
    private final BizModuleMapper bizModuleMapper;
    private final BizModuleComponentMapper componentMapper;
    private final TenantModuleSubscriptionMapper subscriptionMapper;
    private final PasswordEncoder passwordEncoder;

    public PlatformServiceImpl(SysTenantMapper tenantMapper, SysUserMapper userMapper,
            SysRoleMapper roleMapper, SysMenuMapper menuMapper, SysPageMapper pageMapper,
            SysCompanyMapper companyMapper, BizModuleMapper bizModuleMapper,
            BizModuleComponentMapper componentMapper,
            TenantModuleSubscriptionMapper subscriptionMapper,
            PasswordEncoder passwordEncoder) {
        this.tenantMapper = tenantMapper;
        this.userMapper = userMapper;
        this.roleMapper = roleMapper;
        this.menuMapper = menuMapper;
        this.pageMapper = pageMapper;
        this.companyMapper = companyMapper;
        this.bizModuleMapper = bizModuleMapper;
        this.componentMapper = componentMapper;
        this.subscriptionMapper = subscriptionMapper;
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
        validateLicenseRange(request.licenseStart(), request.licenseEnd());
        SysTenant existing = tenantMapper.selectAnyByCode(code);
        if (existing != null && isEnabled(existing.getDeleted())) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_CODE_EXISTS, "Tenant code already exists");
        }
        Long id;
        if (existing != null) {
            tenantMapper.restore(existing.getId(), name, status);
            id = existing.getId();
            SysTenant restored = tenantMapper.selectById(id);
            applyLicenseFields(restored, request.nameEn(), request.licenseStart(), request.licenseEnd());
            tenantMapper.updateById(restored);
        } else {
            SysTenant tenant = new SysTenant();
            tenant.setCode(code);
            tenant.setName(name);
            tenant.setStatus(status);
            applyLicenseFields(tenant, request.nameEn(), request.licenseStart(), request.licenseEnd());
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
        validateLicenseRange(request.licenseStart(), request.licenseEnd());
        tenant.setName(request.name().trim());
        applyLicenseFields(tenant, request.nameEn(), request.licenseStart(), request.licenseEnd());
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

        Map<Long, Long> moduleIdMap = new HashMap<>();
        for (BizModule source : bizModuleMapper.selectList(Wrappers.<BizModule>lambdaQuery()
                .eq(BizModule::getTenantId, baselineId)
                .orderByAsc(BizModule::getId))) {
            BizModule existing = bizModuleMapper.selectAnyByCode(targetId, source.getCode());
            if (existing != null) {
                moduleIdMap.put(source.getId(), existing.getId());
                continue;
            }
            BizModule copy = new BizModule();
            copy.setTenantId(targetId);
            copy.setCode(source.getCode());
            copy.setName(source.getName());
            copy.setDescription(source.getDescription());
            copy.setIcon(source.getIcon());
            copy.setCategory(source.getCategory());
            copy.setVersion(source.getVersion());
            copy.setStatus(source.getStatus());
            copy.setCreatedBy(operator);
            copy.setUpdatedBy(operator);
            bizModuleMapper.insert(copy);
            moduleIdMap.put(source.getId(), copy.getId());
        }
        for (BizModuleComponent source : componentMapper.selectList(Wrappers.<BizModuleComponent>lambdaQuery()
                .eq(BizModuleComponent::getTenantId, baselineId)
                .orderByAsc(BizModuleComponent::getId))) {
            Long mappedModuleId = moduleIdMap.get(source.getModuleId());
            if (mappedModuleId == null) continue;
            if (componentMapper.selectAnyByPageCode(targetId, source.getPageCode()) != null) continue;
            BizModuleComponent copy = new BizModuleComponent();
            copy.setTenantId(targetId);
            copy.setModuleId(mappedModuleId);
            copy.setCode(source.getCode());
            copy.setName(source.getName());
            copy.setPageCode(source.getPageCode());
            copy.setIcon(source.getIcon());
            copy.setPermission(source.getPermission());
            copy.setLayoutJson(source.getLayoutJson());
            copy.setSort(source.getSort());
            copy.setCreatedBy(operator);
            copy.setUpdatedBy(operator);
            componentMapper.insert(copy);
        }

        String username = request.adminUsername().trim();
        String nickname = request.adminNickname().trim();
        String hash = passwordEncoder.encode(request.adminPassword());
        Long companyId = ensureHeadquartersCompany(targetId, target.getName(), target.getNameEn(), operator);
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
            user.setCompanyId(companyId);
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
            if (admin.getCompanyId() == null) admin.setCompanyId(companyId);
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

    @Override
    public List<TenantModuleLicenseResponse> listModuleLicenses(AuthPrincipal principal, Long tenantId) {
        requirePlatform(principal);
        loadTenant(tenantId);
        return bizModuleMapper.selectList(Wrappers.<BizModule>lambdaQuery()
                        .eq(BizModule::getTenantId, tenantId)
                        .orderByAsc(BizModule::getId))
                .stream()
                .map(module -> toLicenseResponse(module,
                        subscriptionMapper.selectOne(Wrappers.<TenantModuleSubscription>lambdaQuery()
                                .eq(TenantModuleSubscription::getTenantId, tenantId)
                                .eq(TenantModuleSubscription::getModuleId, module.getId()))))
                .toList();
    }

    @Override
    @Transactional
    public TenantModuleLicenseResponse upsertModuleLicense(
            AuthPrincipal principal, Long tenantId, Long moduleId, TenantModuleLicenseRequest request) {
        requirePlatform(principal);
        loadTenant(tenantId);
        BizModule module = bizModuleMapper.selectOne(Wrappers.<BizModule>lambdaQuery()
                .eq(BizModule::getTenantId, tenantId)
                .eq(BizModule::getId, moduleId));
        if (module == null) {
            throw BusinessException.notFound(PlatformErrorCodes.MODULE_NOT_FOUND, "Module not found");
        }
        validateLicenseRange(request.startsOn(), request.endsOn());
        TenantModuleSubscription subscription = subscriptionMapper.selectAny(tenantId, moduleId);
        if (subscription == null) {
            subscription = new TenantModuleSubscription();
            subscription.setTenantId(tenantId);
            subscription.setModuleId(moduleId);
        }
        subscription.setModuleVersion(module.getVersion());
        subscription.setStartsOn(request.startsOn());
        subscription.setEndsOn(request.endsOn());
        subscription.setStatus(request.active() ? "active" : "inactive");
        subscription.setSubscribedBy(principal.username());
        if (subscription.getId() == null) subscriptionMapper.insert(subscription);
        else subscriptionMapper.updateById(subscription);
        return toLicenseResponse(module, subscription);
    }

    @Override
    public List<CompanyResponse> listCompanies(AuthPrincipal principal, Long tenantId) {
        requirePlatform(principal);
        loadTenant(tenantId);
        return companyMapper.selectList(Wrappers.<SysCompany>lambdaQuery()
                        .eq(SysCompany::getTenantId, tenantId)
                        .orderByAsc(SysCompany::getSort)
                        .orderByAsc(SysCompany::getId))
                .stream().map(this::toCompanyResponse).toList();
    }

    @Override
    @Transactional
    public CompanyResponse createCompany(AuthPrincipal principal, Long tenantId, CompanyRequest request) {
        requirePlatform(principal);
        loadTenant(tenantId);
        String code = request.code().trim();
        String name = request.name().trim();
        int status = request.status() == null ? STATUS_ENABLED : request.status();
        if (status != 0 && status != 1) {
            throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION, "Invalid company status");
        }
        validateCompanyParent(tenantId, request.parentId(), null);
        SysCompany existing = companyMapper.selectAnyByCode(tenantId, code);
        if (existing != null && isEnabled(existing.getDeleted())) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_CODE_EXISTS, "Company code already exists");
        }
        SysCompany company = existing == null ? new SysCompany() : existing;
        company.setDeleted(0);
        company.setTenantId(tenantId);
        company.setParentId(request.parentId());
        company.setCode(code);
        company.setName(name);
        company.setNameEn(blankToNull(request.nameEn()));
        company.setCompanyType(request.companyType());
        company.setStatus(status);
        company.setSort(request.sort() == null ? 0 : request.sort());
        company.setUpdatedBy(principal.username());
        if (existing == null) {
            company.setCreatedBy(principal.username());
            companyMapper.insert(company);
        } else {
            companyMapper.updateById(company);
        }
        return toCompanyResponse(companyMapper.selectById(company.getId()));
    }

    @Override
    @Transactional
    public CompanyResponse updateCompany(AuthPrincipal principal, Long id, CompanyRequest request) {
        requirePlatform(principal);
        SysCompany company = loadCompany(id);
        String code = request.code().trim();
        if (!code.equals(company.getCode())
                && companyMapper.selectAnyByCode(company.getTenantId(), code) != null) {
            throw BusinessException.conflict(PlatformErrorCodes.TENANT_CODE_EXISTS, "Company code already exists");
        }
        validateCompanyParent(company.getTenantId(), request.parentId(), id);
        int status = request.status() == null ? STATUS_ENABLED : request.status();
        if (status != 0 && status != 1) {
            throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION, "Invalid company status");
        }
        company.setParentId(request.parentId());
        company.setCode(code);
        company.setName(request.name().trim());
        company.setNameEn(blankToNull(request.nameEn()));
        company.setCompanyType(request.companyType());
        company.setStatus(status);
        if (request.sort() != null) company.setSort(request.sort());
        company.setUpdatedBy(principal.username());
        companyMapper.updateById(company);
        return toCompanyResponse(companyMapper.selectById(id));
    }

    @Override
    @Transactional
    public void deleteCompany(AuthPrincipal principal, Long id) {
        requirePlatform(principal);
        SysCompany company = loadCompany(id);
        if (companyMapper.countChildren(company.getTenantId(), id) > 0
                || companyMapper.countUsers(id) > 0) {
            throw BusinessException.conflict(PlatformErrorCodes.COMPANY_IN_USE,
                    "Company still has child companies or users");
        }
        companyMapper.deleteById(id);
    }

    private Long ensureHeadquartersCompany(Long tenantId, String name, String nameEn, String operator) {
        SysCompany existing = companyMapper.selectList(Wrappers.<SysCompany>lambdaQuery()
                        .eq(SysCompany::getTenantId, tenantId)
                        .eq(SysCompany::getCompanyType, "headquarters")
                        .orderByAsc(SysCompany::getId))
                .stream().findFirst().orElse(null);
        if (existing != null) return existing.getId();
        SysCompany company = new SysCompany();
        company.setTenantId(tenantId);
        company.setParentId(null);
        company.setCode("hq");
        company.setName(name);
        company.setNameEn(blankToNull(nameEn));
        company.setCompanyType("headquarters");
        company.setStatus(STATUS_ENABLED);
        company.setSort(1);
        company.setCreatedBy(operator);
        company.setUpdatedBy(operator);
        companyMapper.insert(company);
        return company.getId();
    }

    private void validateCompanyParent(Long tenantId, Long parentId, Long selfId) {
        if (parentId == null) return;
        if (selfId != null && parentId.equals(selfId)) {
            throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION,
                    "A company cannot be its own parent");
        }
        SysCompany parent = companyMapper.selectById(parentId);
        if (parent == null || !tenantId.equals(parent.getTenantId()) || !isEnabled(parent.getDeleted())) {
            throw BusinessException.notFound(PlatformErrorCodes.COMPANY_NOT_FOUND, "Parent company not found");
        }
        Long cursor = parent.getParentId();
        int guard = 0;
        while (cursor != null && guard++ < 64) {
            if (selfId != null && cursor.equals(selfId)) {
                throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION,
                        "Company hierarchy contains a cycle");
            }
            SysCompany ancestor = companyMapper.selectById(cursor);
            cursor = ancestor == null ? null : ancestor.getParentId();
        }
    }

    private SysCompany loadCompany(Long id) {
        SysCompany company = companyMapper.selectById(id);
        if (company == null) {
            throw BusinessException.notFound(PlatformErrorCodes.COMPANY_NOT_FOUND, "Company not found");
        }
        return company;
    }

    private CompanyResponse toCompanyResponse(SysCompany company) {
        return new CompanyResponse(company.getId(), company.getTenantId(), company.getParentId(),
                company.getCode(), company.getName(), company.getNameEn(), company.getCompanyType(),
                company.getStatus(), company.getSort(), companyMapper.countUsers(company.getId()),
                company.getCreatedAt() == null ? null : company.getCreatedAt().toString());
    }

    private TenantModuleLicenseResponse toLicenseResponse(
            BizModule module, TenantModuleSubscription subscription) {
        LocalDate end = subscription == null ? null : subscription.getEndsOn();
        String status = subscription == null ? "inactive" : subscription.getStatus();
        String licenseStatus;
        if (!"active".equals(status)) {
            licenseStatus = "inactive";
        } else if (end != null && end.isBefore(LocalDate.now())) {
            licenseStatus = "expired";
        } else {
            licenseStatus = licenseStatus(end);
        }
        return new TenantModuleLicenseResponse(module.getId(), module.getCode(), module.getName(),
                subscription == null ? null : subscription.getStartsOn(), end, status, licenseStatus,
                "active".equals(status) ? daysRemaining(end) : null);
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
        LocalDate end = tenant.getLicenseEnd();
        return new TenantResponse(tenant.getId(), tenant.getCode(), tenant.getName(), tenant.getNameEn(),
                tenant.getLicenseStart(), end, licenseStatus(end), daysRemaining(end), ISOLATION,
                tenant.getStatus(), PLATFORM_CODE.equals(tenant.getCode()), userCount,
                tenant.getCreatedAt() == null ? null : tenant.getCreatedAt().toString());
    }

    private void applyLicenseFields(SysTenant tenant, String nameEn, LocalDate start, LocalDate end) {
        tenant.setNameEn(blankToNull(nameEn));
        tenant.setLicenseStart(start);
        tenant.setLicenseEnd(end);
    }

    private void validateLicenseRange(LocalDate start, LocalDate end) {
        if (start != null && end != null && end.isBefore(start)) {
            throw new BusinessException(PlatformErrorCodes.INVALID_INITIALIZATION,
                    "License end must not precede start");
        }
    }

    private String licenseStatus(LocalDate end) {
        if (end == null) return "unlimited";
        LocalDate today = LocalDate.now();
        if (end.isBefore(today)) return "expired";
        if (!end.isAfter(today.plusDays(EXPIRING_DAYS))) return "expiring";
        return "active";
    }

    private Long daysRemaining(LocalDate end) {
        return end == null ? null : ChronoUnit.DAYS.between(LocalDate.now(), end);
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private boolean isEnabled(Integer deleted) {
        return deleted == null || deleted == 0;
    }
}
