package com.macauskylink.amms.modules.market.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.market.MarketErrorCodes;
import com.macauskylink.amms.modules.market.dto.request.ComponentSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.ModuleSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.SubscriptionRequest;
import com.macauskylink.amms.modules.market.dto.response.ComponentResponse;
import com.macauskylink.amms.modules.market.dto.response.ModuleResponse;
import com.macauskylink.amms.modules.market.entity.BizModule;
import com.macauskylink.amms.modules.market.entity.BizModuleComponent;
import com.macauskylink.amms.modules.market.entity.TenantModuleSubscription;
import com.macauskylink.amms.modules.market.entity.TenantSubscriptionComponent;
import com.macauskylink.amms.modules.market.mapper.BizModuleComponentMapper;
import com.macauskylink.amms.modules.market.mapper.BizModuleMapper;
import com.macauskylink.amms.modules.market.mapper.TenantModuleSubscriptionMapper;
import com.macauskylink.amms.modules.market.mapper.TenantSubscriptionComponentMapper;
import com.macauskylink.amms.modules.market.service.MarketService;
import com.macauskylink.amms.modules.page.PageErrorCodes;
import com.macauskylink.amms.modules.page.TenantResolver;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.sys.entity.SysPermission;
import com.macauskylink.amms.modules.sys.mapper.SysPermissionMapper;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 业务模块中心：IT 运维构建模块与子部件，租户勾选子部件订阅启用。
 * 订阅事务把所选子部件展开为 sys_menu + sys_page（copy-on-use），退订按来源回收，
 * 不生成前端源码，所有业务页复用同一个 /p/:pageCode 与 TablePlugin。
 */
@Service
public class MarketServiceImpl implements MarketService {

    private static final Pattern CODE_PATTERN = Pattern.compile("^[a-z][a-z0-9_-]{1,31}$");
    private static final String SOURCE_MODULE = "module";

    private final BizModuleMapper moduleMapper;
    private final BizModuleComponentMapper componentMapper;
    private final TenantModuleSubscriptionMapper subscriptionMapper;
    private final TenantSubscriptionComponentMapper selectedMapper;
    private final SysMenuMapper menuMapper;
    private final SysPageMapper pageMapper;
    private final SysPermissionMapper permissionMapper;
    private final TenantResolver tenantResolver;
    private final ObjectMapper objectMapper;
    private final JdbcTemplate jdbc;

    public MarketServiceImpl(BizModuleMapper moduleMapper, BizModuleComponentMapper componentMapper,
            TenantModuleSubscriptionMapper subscriptionMapper,
            TenantSubscriptionComponentMapper selectedMapper, SysMenuMapper menuMapper,
            SysPageMapper pageMapper, SysPermissionMapper permissionMapper,
            TenantResolver tenantResolver, ObjectMapper objectMapper, JdbcTemplate jdbc) {
        this.moduleMapper = moduleMapper;
        this.componentMapper = componentMapper;
        this.subscriptionMapper = subscriptionMapper;
        this.selectedMapper = selectedMapper;
        this.menuMapper = menuMapper;
        this.pageMapper = pageMapper;
        this.permissionMapper = permissionMapper;
        this.tenantResolver = tenantResolver;
        this.objectMapper = objectMapper;
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ModuleResponse> listModules(AuthPrincipal principal) {
        Long tenantId = tenantResolver.resolve(principal);
        List<BizModule> modules = moduleMapper.selectList(Wrappers.<BizModule>lambdaQuery()
                .eq(BizModule::getTenantId, tenantId)
                .orderByAsc(BizModule::getId));
        Map<Long, List<BizModuleComponent>> componentsByModule = componentMapper.selectList(
                Wrappers.<BizModuleComponent>lambdaQuery()
                        .eq(BizModuleComponent::getTenantId, tenantId)
                        .orderByAsc(BizModuleComponent::getSort)
                        .orderByAsc(BizModuleComponent::getId))
                .stream().collect(Collectors.groupingBy(BizModuleComponent::getModuleId));

        Map<Long, TenantModuleSubscription> activeByModule = subscriptionMapper.selectList(
                Wrappers.<TenantModuleSubscription>lambdaQuery()
                        .eq(TenantModuleSubscription::getTenantId, tenantId)
                        .eq(TenantModuleSubscription::getStatus, "active"))
                .stream().collect(Collectors.toMap(TenantModuleSubscription::getModuleId, Function.identity()));

        return modules.stream()
                .map(module -> toResponse(module, componentsByModule.getOrDefault(module.getId(), List.of()),
                        activeByModule.get(module.getId())))
                .toList();
    }

    @Override
    @Transactional
    public ModuleResponse createModule(AuthPrincipal principal, ModuleSaveRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        String code = requireCode(request.code());
        requireName(request.name());
        if (moduleMapper.selectAnyByCode(tenantId, code) != null) {
            throw BusinessException.conflict(MarketErrorCodes.MODULE_CODE_EXISTS, "Module code already exists");
        }
        BizModule entity = new BizModule();
        entity.setTenantId(tenantId);
        entity.setCode(code);
        entity.setName(request.name().trim());
        entity.setDescription(blankToNull(request.description()));
        entity.setIcon(blankToNull(request.icon()));
        entity.setCategory(blankToNull(request.category()));
        entity.setVersion(0);
        entity.setStatus("draft");
        entity.setCreatedBy(principal.username());
        entity.setUpdatedBy(principal.username());
        moduleMapper.insert(entity);
        return toResponse(entity, List.of(), null);
    }

    @Override
    @Transactional
    public ModuleResponse updateModule(AuthPrincipal principal, Long id, ModuleSaveRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        BizModule entity = loadModule(tenantId, id);
        String code = requireCode(request.code());
        requireName(request.name());
        if (!code.equals(entity.getCode()) && moduleMapper.selectAnyByCode(tenantId, code) != null) {
            throw BusinessException.conflict(MarketErrorCodes.MODULE_CODE_EXISTS, "Module code already exists");
        }
        entity.setCode(code);
        entity.setName(request.name().trim());
        entity.setDescription(blankToNull(request.description()));
        entity.setIcon(blankToNull(request.icon()));
        entity.setCategory(blankToNull(request.category()));
        entity.setUpdatedBy(principal.username());
        moduleMapper.updateById(entity);
        return toResponse(entity, componentsOf(tenantId, id), activeSubscription(tenantId, id));
    }

    @Override
    @Transactional
    public ModuleResponse publishModule(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        BizModule entity = loadModule(tenantId, id);
        List<BizModuleComponent> components = componentsOf(tenantId, id);
        if (components.isEmpty()) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_EMPTY,
                    "Publish a module with at least one component");
        }
        int nextVersion = (entity.getVersion() == null ? 0 : entity.getVersion()) + 1;
        entity.setVersion(nextVersion);
        entity.setStatus("published");
        entity.setUpdatedBy(principal.username());
        moduleMapper.updateById(entity);
        return toResponse(entity, components, activeSubscription(tenantId, id));
    }

    @Override
    @Transactional
    public void deleteModule(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        loadModule(tenantId, id);
        if (activeSubscription(tenantId, id) != null) {
            throw BusinessException.conflict(MarketErrorCodes.MODULE_SUBSCRIBED,
                    "Unsubscribe before deleting the module");
        }
        componentMapper.delete(Wrappers.<BizModuleComponent>lambdaQuery()
                .eq(BizModuleComponent::getTenantId, tenantId)
                .eq(BizModuleComponent::getModuleId, id));
        moduleMapper.deleteById(id);
    }

    @Override
    @Transactional
    public ComponentResponse createComponent(AuthPrincipal principal, Long moduleId, ComponentSaveRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        loadModule(tenantId, moduleId);
        String code = requireCode(request.code());
        String pageCode = requireCode(request.pageCode());
        requireName(request.name());
        String layout = requireLayout(request.layoutJson());
        validatePermission(request.permission());
        if (componentMapper.selectAnyByCode(tenantId, moduleId, code) != null) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_CODE_EXISTS, "Component code already exists");
        }
        if (componentMapper.selectAnyByPageCode(tenantId, pageCode) != null) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_PAGE_CODE_EXISTS, "Page code already exists");
        }
        BizModuleComponent entity = new BizModuleComponent();
        entity.setTenantId(tenantId);
        entity.setModuleId(moduleId);
        entity.setCode(code);
        entity.setName(request.name().trim());
        entity.setPageCode(pageCode);
        entity.setIcon(blankToNull(request.icon()));
        entity.setPermission(blankToNull(request.permission()));
        entity.setLayoutJson(layout);
        entity.setSort(request.sort() == null ? 0 : request.sort());
        entity.setCreatedBy(principal.username());
        entity.setUpdatedBy(principal.username());
        componentMapper.insert(entity);
        return toComponent(entity);
    }

    @Override
    @Transactional
    public ComponentResponse updateComponent(AuthPrincipal principal, Long id, ComponentSaveRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        BizModuleComponent entity = loadComponent(tenantId, id);
        String code = requireCode(request.code());
        String pageCode = requireCode(request.pageCode());
        requireName(request.name());
        String layout = requireLayout(request.layoutJson());
        validatePermission(request.permission());
        if (!code.equals(entity.getCode())
                && componentMapper.selectAnyByCode(tenantId, entity.getModuleId(), code) != null) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_CODE_EXISTS, "Component code already exists");
        }
        if (!pageCode.equals(entity.getPageCode())
                && componentMapper.selectAnyByPageCode(tenantId, pageCode) != null) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_PAGE_CODE_EXISTS, "Page code already exists");
        }
        entity.setCode(code);
        entity.setName(request.name().trim());
        entity.setPageCode(pageCode);
        entity.setIcon(blankToNull(request.icon()));
        entity.setPermission(blankToNull(request.permission()));
        entity.setLayoutJson(layout);
        if (request.sort() != null) entity.setSort(request.sort());
        entity.setUpdatedBy(principal.username());
        componentMapper.updateById(entity);
        return toComponent(entity);
    }

    @Override
    @Transactional
    public void deleteComponent(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        loadComponent(tenantId, id);
        Long used = selectedMapper.selectCount(Wrappers.<TenantSubscriptionComponent>lambdaQuery()
                .eq(TenantSubscriptionComponent::getComponentId, id));
        if (used != null && used > 0) {
            throw BusinessException.conflict(MarketErrorCodes.COMPONENT_IN_USE,
                    "Component is selected by a subscription");
        }
        componentMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void subscribe(AuthPrincipal principal, SubscriptionRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        Long moduleId = request.moduleId();
        BizModule module = loadModule(tenantId, moduleId);
        if (!"published".equals(module.getStatus())) {
            throw BusinessException.conflict(MarketErrorCodes.MODULE_NOT_PUBLISHED,
                    "Module is not published");
        }
        Set<Long> wanted = new LinkedHashSet<>(request.componentIds());
        Map<Long, BizModuleComponent> components = componentMapper.selectList(
                Wrappers.<BizModuleComponent>lambdaQuery()
                        .eq(BizModuleComponent::getTenantId, tenantId)
                        .eq(BizModuleComponent::getModuleId, moduleId)
                        .in(BizModuleComponent::getId, wanted))
                .stream().collect(Collectors.toMap(BizModuleComponent::getId, Function.identity()));
        if (components.size() != wanted.size() || wanted.isEmpty()) {
            throw new BusinessException(MarketErrorCodes.SUBSCRIPTION_INVALID,
                    "Invalid component selection for this module");
        }

        TenantModuleSubscription subscription = upsertSubscription(tenantId, module, principal.username());
        Set<Long> existing = selectedMapper.selectList(Wrappers.<TenantSubscriptionComponent>lambdaQuery()
                .eq(TenantSubscriptionComponent::getSubscriptionId, subscription.getId()))
                .stream().map(TenantSubscriptionComponent::getComponentId)
                .collect(Collectors.toSet());

        Long groupMenuId = ensureGroupMenu(tenantId, module, principal.username());

        for (Long componentId : wanted) {
            if (!existing.contains(componentId)) {
                installComponent(tenantId, module.getId(), groupMenuId,
                        components.get(componentId), principal.username());
            }
        }
        for (Long componentId : existing) {
            if (!wanted.contains(componentId)) {
                BizModuleComponent component = componentMapper.selectById(componentId);
                if (component != null) {
                    uninstallComponent(tenantId, subscription.getId(), component);
                }
            }
        }
        subscription.setModuleVersion(module.getVersion());
        subscriptionMapper.updateById(subscription);
    }

    @Override
    @Transactional
    public void unsubscribe(AuthPrincipal principal, Long moduleId) {
        Long tenantId = tenantResolver.resolve(principal);
        BizModule module = loadModule(tenantId, moduleId);
        TenantModuleSubscription subscription = activeSubscription(tenantId, moduleId);
        if (subscription == null) {
            return;
        }
        String groupCode = "mod_" + module.getCode();
        SysMenu group = menuMapper.selectAnyByCode(tenantId, groupCode);
        if (group != null && SOURCE_MODULE.equals(group.getSource())
                && moduleId.equals(group.getSourceId())) {
            for (SysMenu child : menuMapper.selectList(Wrappers.<SysMenu>lambdaQuery()
                    .eq(SysMenu::getTenantId, tenantId)
                    .eq(SysMenu::getParentId, group.getId())
                    .eq(SysMenu::getSource, SOURCE_MODULE))) {
                removeMenuWithPage(child);
            }
            menuMapper.deleteById(group.getId());
        }
        selectedMapper.delete(Wrappers.<TenantSubscriptionComponent>lambdaQuery()
                .eq(TenantSubscriptionComponent::getSubscriptionId, subscription.getId()));
        subscription.setStatus("inactive");
        subscriptionMapper.updateById(subscription);
    }

    private TenantModuleSubscription upsertSubscription(Long tenantId, BizModule module, String operator) {
        TenantModuleSubscription subscription = subscriptionMapper.selectAny(tenantId, module.getId());
        if (subscription == null) {
            subscription = new TenantModuleSubscription();
            subscription.setTenantId(tenantId);
            subscription.setModuleId(module.getId());
            subscription.setModuleVersion(module.getVersion());
            subscription.setStatus("active");
            subscription.setSubscribedBy(operator);
            subscriptionMapper.insert(subscription);
            return subscription;
        }
        subscription.setStatus("active");
        subscription.setModuleVersion(module.getVersion());
        subscription.setSubscribedBy(operator);
        subscriptionMapper.updateById(subscription);
        return subscription;
    }

    private Long ensureGroupMenu(Long tenantId, BizModule module, String operator) {
        String groupCode = "mod_" + module.getCode();
        SysMenu group = menuMapper.selectAnyByCode(tenantId, groupCode);
        if (group != null) {
            if (!SOURCE_MODULE.equals(group.getSource()) || !module.getId().equals(group.getSourceId())) {
                throw BusinessException.conflict(PageErrorCodes.MENU_CODE_EXISTS,
                        "Menu code already exists: " + groupCode);
            }
            if (group.getDeleted() != null && group.getDeleted() == 1) {
                menuMapper.restoreModule(group.getId(), null, module.getName(), module.getIcon(),
                        "", null, 5, null, module.getId(), operator);
            } else if (!module.getName().equals(group.getName())
                    || !java.util.Objects.equals(blankToNull(module.getIcon()), group.getIcon())) {
                group.setName(module.getName());
                group.setIcon(blankToNull(module.getIcon()));
                group.setUpdatedBy(operator);
                menuMapper.updateById(group);
            }
            return group.getId();
        }
        SysMenu created = new SysMenu();
        created.setTenantId(tenantId);
        created.setParentId(null);
        created.setCode(groupCode);
        created.setName(module.getName());
        created.setIcon(blankToNull(module.getIcon()));
        created.setPath("");
        created.setSort(5);
        created.setVisible(1);
        created.setBuiltin(0);
        created.setSource(SOURCE_MODULE);
        created.setSourceId(module.getId());
        created.setCreatedBy(operator);
        created.setUpdatedBy(operator);
        menuMapper.insert(created);
        return created.getId();
    }

    private void installComponent(Long tenantId, Long moduleId, Long groupMenuId,
            BizModuleComponent component, String operator) {
        String code = component.getPageCode();
        String path = "/p/" + code;

        SysPage page = pageMapper.selectAnyByCode(tenantId, code);
        Long pageId;
        if (page != null) {
            if (!SOURCE_MODULE.equals(page.getSource()) || !component.getId().equals(page.getSourceId())) {
                throw BusinessException.conflict(MarketErrorCodes.COMPONENT_PAGE_CODE_EXISTS,
                        "Page code already exists: " + code);
            }
            if (page.getDeleted() != null && page.getDeleted() == 1) {
                pageMapper.restoreModule(page.getId(), component.getName(), component.getLayoutJson(),
                        component.getPermission(), null, component.getId(), moduleId, operator);
            }
            pageId = page.getId();
        } else {
            SysPage created = new SysPage();
            created.setTenantId(tenantId);
            created.setCode(code);
            created.setName(component.getName());
            created.setRenderMode("schema");
            created.setLayoutJson(component.getLayoutJson());
            created.setVersion(1);
            created.setStatus("published");
            created.setPublishedLayoutJson(component.getLayoutJson());
            created.setPublishedVersion(1);
            created.setPermission(blankToNull(component.getPermission()));
            created.setBuiltin(0);
            created.setSource(SOURCE_MODULE);
            created.setSourceId(component.getId());
            created.setModuleId(moduleId);
            created.setCreatedBy(operator);
            created.setUpdatedBy(operator);
            pageMapper.insert(created);
            pageId = created.getId();
        }

        SysMenu menu = menuMapper.selectAnyByCode(tenantId, code);
        Long menuId;
        if (menu != null) {
            if (!SOURCE_MODULE.equals(menu.getSource()) || !component.getId().equals(menu.getSourceId())) {
                throw BusinessException.conflict(PageErrorCodes.MENU_CODE_EXISTS,
                        "Menu code already exists: " + code);
            }
            if (menu.getDeleted() != null && menu.getDeleted() == 1) {
                menuMapper.restoreModule(menu.getId(), groupMenuId, component.getName(), component.getIcon(),
                        path, component.getPermission(), component.getSort(), pageId,
                        component.getId(), operator);
            }
            menuId = menu.getId();
        } else {
            SysMenu created = new SysMenu();
            created.setTenantId(tenantId);
            created.setParentId(groupMenuId);
            created.setCode(code);
            created.setName(component.getName());
            created.setIcon(blankToNull(component.getIcon()));
            created.setPath(path);
            created.setPermission(blankToNull(component.getPermission()));
            created.setSort(component.getSort() == null ? 0 : component.getSort());
            created.setVisible(1);
            created.setBuiltin(0);
            created.setPageId(pageId);
            created.setSource(SOURCE_MODULE);
            created.setSourceId(component.getId());
            created.setCreatedBy(operator);
            created.setUpdatedBy(operator);
            menuMapper.insert(created);
            menuId = created.getId();
        }

        SysPage linkedPage = pageMapper.selectById(pageId);
        if (linkedPage != null) {
            linkedPage.setMenuId(menuId);
            linkedPage.setUpdatedBy(operator);
            pageMapper.updateById(linkedPage);
        }
        SysMenu linkedMenu = menuMapper.selectById(menuId);
        if (linkedMenu != null) {
            linkedMenu.setPageId(pageId);
            linkedMenu.setUpdatedBy(operator);
            menuMapper.updateById(linkedMenu);
        }

        TenantModuleSubscription subscription = subscriptionMapper.selectAny(tenantId, moduleId);
        TenantSubscriptionComponent link = new TenantSubscriptionComponent();
        link.setTenantId(tenantId);
        link.setSubscriptionId(subscription.getId());
        link.setComponentId(component.getId());
        selectedMapper.insert(link);
        grantPermission(tenantId, component.getPermission());
    }

    private void uninstallComponent(Long tenantId, Long subscriptionId, BizModuleComponent component) {
        SysMenu menu = menuMapper.selectAnyByCode(tenantId, component.getPageCode());
        if (menu != null && SOURCE_MODULE.equals(menu.getSource())
                && component.getId().equals(menu.getSourceId())) {
            removeMenuWithPage(menu);
        }
        selectedMapper.delete(Wrappers.<TenantSubscriptionComponent>lambdaQuery()
                .eq(TenantSubscriptionComponent::getSubscriptionId, subscriptionId)
                .eq(TenantSubscriptionComponent::getComponentId, component.getId()));
    }

    private void removeMenuWithPage(SysMenu menu) {
        if (menu.getPageId() != null) {
            SysPage page = pageMapper.selectById(menu.getPageId());
            if (page != null && (page.getBuiltin() == null || page.getBuiltin() != 1)) {
                pageMapper.deleteById(page.getId());
            }
        }
        menuMapper.deleteById(menu.getId());
    }

    private void grantPermission(Long tenantId, String permission) {
        if (permission == null || permission.isBlank()) return;
        jdbc.update("INSERT IGNORE INTO sys_role_permission (role_id, permission_id) "
                + "SELECT r.id, p.id FROM sys_role r JOIN sys_permission p ON p.code = ? "
                + "WHERE r.tenant_id = ? AND r.code IN ('admin', 'it_ops') AND r.deleted = 0 AND p.deleted = 0",
                permission, tenantId);
    }

    private void validatePermission(String code) {
        String trimmed = blankToNull(code);
        if (trimmed == null) return;
        Long count = permissionMapper.selectCount(Wrappers.<SysPermission>lambdaQuery()
                .eq(SysPermission::getCode, trimmed));
        if (count == null || count == 0) {
            throw new BusinessException(com.macauskylink.amms.modules.sys.SysErrorCodes.PERMISSION_NOT_FOUND,
                    "Unknown permission code: " + trimmed);
        }
    }

    private List<BizModuleComponent> componentsOf(Long tenantId, Long moduleId) {
        return componentMapper.selectList(Wrappers.<BizModuleComponent>lambdaQuery()
                .eq(BizModuleComponent::getTenantId, tenantId)
                .eq(BizModuleComponent::getModuleId, moduleId)
                .orderByAsc(BizModuleComponent::getSort)
                .orderByAsc(BizModuleComponent::getId));
    }

    private TenantModuleSubscription activeSubscription(Long tenantId, Long moduleId) {
        return subscriptionMapper.selectOne(Wrappers.<TenantModuleSubscription>lambdaQuery()
                .eq(TenantModuleSubscription::getTenantId, tenantId)
                .eq(TenantModuleSubscription::getModuleId, moduleId)
                .eq(TenantModuleSubscription::getStatus, "active"));
    }

    private BizModule loadModule(Long tenantId, Long id) {
        BizModule module = moduleMapper.selectOne(Wrappers.<BizModule>lambdaQuery()
                .eq(BizModule::getTenantId, tenantId)
                .eq(BizModule::getId, id));
        if (module == null) {
            throw BusinessException.notFound(MarketErrorCodes.MODULE_NOT_FOUND, "Module not found");
        }
        return module;
    }

    private BizModuleComponent loadComponent(Long tenantId, Long id) {
        BizModuleComponent component = componentMapper.selectOne(Wrappers.<BizModuleComponent>lambdaQuery()
                .eq(BizModuleComponent::getTenantId, tenantId)
                .eq(BizModuleComponent::getId, id));
        if (component == null) {
            throw BusinessException.notFound(MarketErrorCodes.COMPONENT_NOT_FOUND, "Component not found");
        }
        return component;
    }

    private ModuleResponse toResponse(BizModule module, List<BizModuleComponent> components,
            TenantModuleSubscription subscription) {
        List<Long> selectedIds = new ArrayList<>();
        if (subscription != null) {
            selectedIds.addAll(selectedMapper.selectList(Wrappers.<TenantSubscriptionComponent>lambdaQuery()
                    .eq(TenantSubscriptionComponent::getSubscriptionId, subscription.getId()))
                    .stream().map(TenantSubscriptionComponent::getComponentId).toList());
        }
        return new ModuleResponse(module.getId(), module.getCode(), module.getName(), module.getDescription(),
                module.getIcon(), module.getCategory(), module.getVersion(), module.getStatus(),
                subscription != null, selectedIds, components.stream().map(this::toComponent).toList());
    }

    private ComponentResponse toComponent(BizModuleComponent component) {
        return new ComponentResponse(component.getId(), component.getModuleId(), component.getCode(),
                component.getName(), component.getPageCode(), component.getIcon(),
                component.getPermission(), component.getLayoutJson(), component.getSort());
    }

    private String requireCode(String value) {
        String code = value == null ? "" : value.trim();
        if (!CODE_PATTERN.matcher(code).matches()) {
            throw new BusinessException(MarketErrorCodes.INVALID_LAYOUT, "Invalid code format");
        }
        return code;
    }

    private void requireName(String value) {
        if (value == null || value.isBlank()) {
            throw new BusinessException(MarketErrorCodes.INVALID_LAYOUT, "Name is required");
        }
    }

    private String requireLayout(String json) {
        if (json == null || json.isBlank()) {
            throw new BusinessException(MarketErrorCodes.INVALID_LAYOUT, "Layout JSON is required");
        }
        try {
            JsonNode node = objectMapper.readTree(json);
            if (node == null || !node.isObject()) {
                throw new BusinessException(MarketErrorCodes.INVALID_LAYOUT, "Layout must be a JSON object");
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(MarketErrorCodes.INVALID_LAYOUT, "Invalid layout JSON");
        }
        return json;
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
