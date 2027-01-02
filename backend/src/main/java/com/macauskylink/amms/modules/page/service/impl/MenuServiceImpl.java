package com.macauskylink.amms.modules.page.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.page.PageErrorCodes;
import com.macauskylink.amms.modules.page.TenantResolver;
import com.macauskylink.amms.modules.page.dto.request.MenuCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.MenuUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.MenuNodeResponse;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.page.service.MenuService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 菜单管理：后端下发并按权限码过滤；新建菜单时自动创建 placeholder 页面。 */
@Service
public class MenuServiceImpl implements MenuService {

    private static final Pattern CODE_PATTERN = Pattern.compile("^[a-z][a-z0-9_-]{1,31}$");
    private static final int BUILTIN_FLAG = 1;

    private final SysMenuMapper menuMapper;
    private final SysPageMapper pageMapper;
    private final TenantResolver tenantResolver;

    public MenuServiceImpl(SysMenuMapper menuMapper, SysPageMapper pageMapper,
            TenantResolver tenantResolver) {
        this.menuMapper = menuMapper;
        this.pageMapper = pageMapper;
        this.tenantResolver = tenantResolver;
    }

    @Override
    public List<MenuNodeResponse> tree(AuthPrincipal principal) {
        Long tenantId = tenantResolver.resolve(principal);
        List<SysMenu> menus = loadMenus(tenantId);
        Set<Long> licensedModuleMenuIds = new HashSet<>(menuMapper.selectLicensedModuleMenuIds(tenantId));
        Collection<? extends GrantedAuthority> authorities = currentAuthorities();
        return buildTree(menus.stream()
                .filter(menu -> menu.getVisible() == null || menu.getVisible() == 1)
                // 按钮节点（F）只作为授权资源，不进入导航
                .filter(menu -> !"F".equals(menu.getMenuType()))
                // 模块授权过期后隐藏对应菜单与目录
                .filter(menu -> !"module".equals(menu.getSource())
                        || licensedModuleMenuIds.contains(menu.getId()))
                .filter(menu -> allows(menu.getPermission(), authorities))
                .toList());
    }

    @Override
    public List<MenuNodeResponse> all(AuthPrincipal principal) {
        return buildTree(loadMenus(tenantResolver.resolve(principal)));
    }

    @Override
    @Transactional
    public MenuNodeResponse create(AuthPrincipal principal, MenuCreateRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        String code = request.code().trim();
        String name = request.name().trim();
        if (!CODE_PATTERN.matcher(code).matches() || name.isEmpty()) {
            throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Invalid menu code or name");
        }
        validatePermission(principal, request.permission());
        Long parentId = request.parentId();
        if (parentId != null && loadMenu(tenantId, parentId) == null) {
            throw BusinessException.notFound(PageErrorCodes.MENU_NOT_FOUND, "Parent menu not found");
        }
        SysMenu existing = menuMapper.selectAnyByCode(tenantId, code);
        if (existing != null && (existing.getDeleted() == null || existing.getDeleted() == 0)) {
            throw BusinessException.conflict(PageErrorCodes.MENU_CODE_EXISTS, "Menu code already exists");
        }
        String path = "/p/" + code;

        SysPage page = new SysPage();
        page.setTenantId(tenantId);
        page.setCode(code);
        page.setName(name);
        page.setRenderMode("placeholder");
        page.setVersion(0);
        page.setStatus("draft");
        page.setPublishedVersion(0);
        page.setPermission(blankToNull(request.permission()));
        page.setBuiltin(0);
        page.setCreatedBy(principal.username());
        page.setUpdatedBy(principal.username());
        pageMapper.insert(page);

        Long menuId;
        if (existing != null) {
            menuMapper.restore(existing.getId(), name, path, blankToNull(request.permission()),
                    blankToNull(request.icon()), blankToNull(request.i18nKey()), null,
                    blankToNull(request.keywords()), request.sort() == null ? 0 : request.sort(),
                    request.visible() == null ? 1 : request.visible(), page.getId(), principal.username());
            menuId = existing.getId();
        } else {
            SysMenu menu = new SysMenu();
            menu.setTenantId(tenantId);
            menu.setParentId(parentId);
            menu.setCode(code);
            menu.setName(name);
            menu.setPath(path);
            menu.setPermission(blankToNull(request.permission()));
            menu.setIcon(blankToNull(request.icon()));
            menu.setI18nKey(blankToNull(request.i18nKey()));
            menu.setKeywords(blankToNull(request.keywords()));
            menu.setSort(request.sort() == null ? 0 : request.sort());
            menu.setVisible(request.visible() == null ? 1 : request.visible());
            menu.setBuiltin(0);
            menu.setPageId(page.getId());
            menu.setCreatedBy(principal.username());
            menu.setUpdatedBy(principal.username());
            menuMapper.insert(menu);
            menuId = menu.getId();
        }
        page.setMenuId(menuId);
        pageMapper.updateById(page);
        return toResponse(menuMapper.selectById(menuId), List.of());
    }

    @Override
    @Transactional
    public MenuNodeResponse update(AuthPrincipal principal, Long id, MenuUpdateRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        SysMenu menu = loadMenu(tenantId, id);
        if (menu == null) {
            throw BusinessException.notFound(PageErrorCodes.MENU_NOT_FOUND, "Menu not found");
        }
        if ("module".equals(menu.getSource())) {
            throw BusinessException.conflict(
                    com.macauskylink.amms.modules.market.MarketErrorCodes.MENU_MODULE_MANAGED,
                    "Module-generated menu is managed by subscription");
        }
        validatePermission(principal, request.permission());
        boolean builtin = isBuiltin(menu);
        if (!builtin) {
            menu.setPath(blankToNull(request.path()));
            menu.setModule(blankToNull(request.module()));
            Long parentId = request.parentId();
            if (parentId != null && !parentId.equals(id)) {
                if (loadMenu(tenantId, parentId) == null) {
                    throw BusinessException.notFound(PageErrorCodes.MENU_NOT_FOUND, "Parent menu not found");
                }
                menu.setParentId(parentId);
            }
        } else if (request.path() != null && !request.path().equals(menu.getPath())) {
            throw BusinessException.conflict(PageErrorCodes.MENU_BUILTIN, "Built-in menu path cannot be changed");
        }
        menu.setName(request.name().trim());
        menu.setPermission(blankToNull(request.permission()));
        menu.setIcon(blankToNull(request.icon()));
        menu.setI18nKey(blankToNull(request.i18nKey()));
        menu.setKeywords(blankToNull(request.keywords()));
        menu.setSort(request.sort() == null ? menu.getSort() : request.sort());
        menu.setVisible(request.visible() == null ? menu.getVisible() : request.visible());
        menu.setUpdatedBy(principal.username());
        menuMapper.updateById(menu);

        if (menu.getPageId() != null) {
            SysPage page = pageMapper.selectById(menu.getPageId());
            if (page != null) {
                page.setName(menu.getName());
                page.setPermission(menu.getPermission());
                page.setUpdatedBy(principal.username());
                pageMapper.updateById(page);
            }
        }
        return toResponse(menu, null);
    }

    @Override
    @Transactional
    public void delete(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        SysMenu menu = loadMenu(tenantId, id);
        if (menu == null) {
            throw BusinessException.notFound(PageErrorCodes.MENU_NOT_FOUND, "Menu not found");
        }
        if (isBuiltin(menu)) {
            throw BusinessException.conflict(PageErrorCodes.MENU_BUILTIN, "Built-in menu cannot be deleted");
        }
        if ("module".equals(menu.getSource())) {
            throw BusinessException.conflict(
                    com.macauskylink.amms.modules.market.MarketErrorCodes.MENU_MODULE_MANAGED,
                    "Module-generated menu is removed by unsubscribe");
        }
        if (menuMapper.countChildren(tenantId, id) > 0) {
            throw BusinessException.conflict(PageErrorCodes.MENU_HAS_CHILDREN, "Menu still has child nodes");
        }
        if (menu.getPageId() != null) {
            SysPage page = pageMapper.selectById(menu.getPageId());
            if (page != null && !isBuiltinPage(page)) {
                pageMapper.deleteById(page.getId());
            }
        }
        menuMapper.deleteById(id);
    }

    private List<SysMenu> loadMenus(Long tenantId) {
        return menuMapper.selectList(Wrappers.<SysMenu>lambdaQuery()
                .eq(SysMenu::getTenantId, tenantId)
                .orderByAsc(SysMenu::getSort)
                .orderByAsc(SysMenu::getId));
    }

    private SysMenu loadMenu(Long tenantId, Long id) {
        return menuMapper.selectOne(Wrappers.<SysMenu>lambdaQuery()
                .eq(SysMenu::getTenantId, tenantId)
                .eq(SysMenu::getId, id));
    }

    private void validatePermission(AuthPrincipal principal, String code) {
        String trimmed = blankToNull(code);
        if (trimmed == null) return;
        // 权限码唯一来源是 sys_menu.permission（M/C/F 资源树），按钮与菜单访问权都在这里登记
        if (menuMapper.countByPermission(tenantResolver.resolve(principal), trimmed) == 0) {
            throw new BusinessException(com.macauskylink.amms.modules.sys.SysErrorCodes.PERMISSION_NOT_FOUND,
                    "Unknown permission code: " + trimmed);
        }
    }

    /** Build a nested menu tree; leaf nodes keep children = null for frontend filtering. */
    private List<MenuNodeResponse> buildTree(List<SysMenu> menus) {
        Map<Long, List<SysMenu>> byParent = new HashMap<>();
        for (SysMenu menu : menus) {
            byParent.computeIfAbsent(menu.getParentId() == null ? 0L : menu.getParentId(), k -> new ArrayList<>())
                    .add(menu);
        }
        return childrenOf(byParent, 0L);
    }

    private List<MenuNodeResponse> childrenOf(Map<Long, List<SysMenu>> byParent, Long parentId) {
        List<SysMenu> siblings = byParent.get(parentId);
        if (siblings == null || siblings.isEmpty()) return List.of();
        siblings.sort(Comparator.comparing(SysMenu::getSort, Comparator.nullsLast(Integer::compareTo))
                .thenComparing(SysMenu::getId));
        List<MenuNodeResponse> result = new ArrayList<>();
        for (SysMenu menu : siblings) {
            List<MenuNodeResponse> children = childrenOf(byParent, menu.getId());
            result.add(toResponse(menu, children.isEmpty() ? null : children));
        }
        return result;
    }

    private MenuNodeResponse toResponse(SysMenu menu, List<MenuNodeResponse> children) {
        return new MenuNodeResponse(menu.getId(), menu.getParentId(), menu.getCode(), menu.getName(),
                menu.getI18nKey(), menu.getIcon(), menu.getPath(), menu.getModule(), menu.getMenuType(),
                menu.getPermission(),
                menu.getKeywords(), menu.getSort(), menu.getVisible(), isBuiltin(menu), menu.getPageId(), children,
                menu.getSource() == null ? "manual" : menu.getSource());
    }

    private boolean isBuiltin(SysMenu menu) {
        return menu.getBuiltin() != null && menu.getBuiltin() == BUILTIN_FLAG;
    }

    private boolean isBuiltinPage(SysPage page) {
        return page.getBuiltin() != null && page.getBuiltin() == BUILTIN_FLAG;
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Collection<? extends GrantedAuthority> currentAuthorities() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? List.of() : auth.getAuthorities();
    }

    private boolean allows(String required, Collection<? extends GrantedAuthority> authorities) {
        if (required == null || required.isBlank()) return true;
        for (GrantedAuthority authority : authorities) {
            String granted = authority.getAuthority();
            if ("*".equals(granted) || required.equals(granted)) return true;
            if (granted.endsWith(":*") && required.startsWith(granted.substring(0, granted.length() - 1))) {
                return true;
            }
        }
        return false;
    }
}
