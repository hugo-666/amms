package com.macauskylink.amms.modules.sys.dto.response;

import java.util.List;

/** 权限资源树节点：M 目录 → C 菜单 → F 按钮，来自 sys_menu（唯一权限来源）。 */
public record PermissionTreeNode(
        Long id,
        Long parentId,
        String menuType,
        String code,
        String name,
        String i18nKey,
        String permission,
        Integer sort,
        Boolean builtin,
        List<PermissionTreeNode> children) {
}
