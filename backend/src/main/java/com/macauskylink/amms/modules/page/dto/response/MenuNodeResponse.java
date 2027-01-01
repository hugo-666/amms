package com.macauskylink.amms.modules.page.dto.response;

import java.util.List;

public record MenuNodeResponse(
        Long id,
        Long parentId,
        String code,
        String name,
        String i18nKey,
        String icon,
        String path,
        String module,
        String menuType,
        String permission,
        String keywords,
        Integer sort,
        Integer visible,
        Boolean builtin,
        Long pageId,
        List<MenuNodeResponse> children,
        String source) {

    public MenuNodeResponse withChildren(List<MenuNodeResponse> next) {
        return new MenuNodeResponse(id, parentId, code, name, i18nKey, icon, path, module,
                menuType, permission, keywords, sort, visible, builtin, pageId, next, source);
    }
}
