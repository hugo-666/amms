package com.macauskylink.amms.modules.page.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysMenuMapper extends BaseMapper<SysMenu> {

    @Select("SELECT * FROM sys_menu WHERE tenant_id = #{tenantId} AND code = #{code} LIMIT 1")
    SysMenu selectAnyByCode(@Param("tenantId") Long tenantId, @Param("code") String code);

    @Select("SELECT COUNT(*) FROM sys_menu WHERE tenant_id = #{tenantId} AND parent_id = #{parentId} AND deleted = 0")
    long countChildren(@Param("tenantId") Long tenantId, @Param("parentId") Long parentId);

    /** 权限码在资源树（M/C/F）中的登记数；按钮与菜单访问权共用 sys_menu.permission */
    @Select("SELECT COUNT(*) FROM sys_menu "
            + "WHERE tenant_id = #{tenantId} AND permission = #{permission} AND deleted = 0")
    long countByPermission(@Param("tenantId") Long tenantId, @Param("permission") String permission);

    /** 平铺权限目录（含按钮）：已登记权限码的 M/C/F 节点 */
    @Select("SELECT * FROM sys_menu "
            + "WHERE tenant_id = #{tenantId} AND permission IS NOT NULL AND deleted = 0 ORDER BY id")
    List<SysMenu> selectPermissionNodes(@Param("tenantId") Long tenantId);

    /** 按权限码集合取资源树节点（C/F），供角色授权把权限码换算为菜单 ID */
    @Select("<script>SELECT * FROM sys_menu WHERE tenant_id = #{tenantId} AND deleted = 0 "
            + "AND menu_type IN ('C', 'F') AND permission IN "
            + "<foreach collection='codes' item='code' open='(' separator=',' close=')'>#{code}</foreach>"
            + " ORDER BY id</script>")
    List<SysMenu> selectByPermissionCodes(@Param("tenantId") Long tenantId, @Param("codes") java.util.Collection<String> codes);

    /** 模块授权仍有效的模块生成菜单 ID；过滤下推到 SQL，过期模块菜单不进入导航 */
    @Select("SELECT m.id FROM sys_menu m JOIN biz_module b ON b.tenant_id = m.tenant_id "
            + "AND b.id = m.source_id AND b.deleted = 0 "
            + "JOIN tenant_module_subscription s ON s.tenant_id = b.tenant_id AND s.module_id = b.id "
            + "AND s.status = 'active' AND s.deleted = 0 "
            + "AND (s.ends_on IS NULL OR s.ends_on >= CURDATE()) "
            + "WHERE m.tenant_id = #{tenantId} AND m.source = 'module' AND m.path = '' AND m.deleted = 0 "
            + "UNION "
            + "SELECT m.id FROM sys_menu m JOIN biz_module_component c ON c.tenant_id = m.tenant_id "
            + "AND c.id = m.source_id AND c.deleted = 0 "
            + "JOIN biz_module b ON b.tenant_id = c.tenant_id AND b.id = c.module_id AND b.deleted = 0 "
            + "JOIN tenant_module_subscription s ON s.tenant_id = b.tenant_id AND s.module_id = b.id "
            + "AND s.status = 'active' AND s.deleted = 0 "
            + "AND (s.ends_on IS NULL OR s.ends_on >= CURDATE()) "
            + "WHERE m.tenant_id = #{tenantId} AND m.source = 'module' AND (m.path IS NULL OR m.path <> '') AND m.deleted = 0")
    List<Long> selectLicensedModuleMenuIds(@Param("tenantId") Long tenantId);

    @Update("UPDATE sys_menu SET deleted = 0, name = #{name}, path = #{path}, permission = #{permission}, "
            + "icon = #{icon}, i18n_key = #{i18nKey}, module = #{module}, keywords = #{keywords}, "
            + "sort = #{sort}, visible = #{visible}, builtin = 0, page_id = #{pageId}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("name") String name, @Param("path") String path,
            @Param("permission") String permission, @Param("icon") String icon,
            @Param("i18nKey") String i18nKey, @Param("module") String module,
            @Param("keywords") String keywords, @Param("sort") Integer sort,
            @Param("visible") Integer visible, @Param("pageId") Long pageId,
            @Param("operator") String operator);

    /** 恢复已逻辑删除的内置菜单/按钮节点（租户初始化基线复制） */
    @Update("UPDATE sys_menu SET deleted = 0, parent_id = #{parentId}, name = #{name}, "
            + "icon = #{icon}, i18n_key = #{i18nKey}, path = #{path}, module = #{module}, "
            + "menu_type = #{menuType}, permission = #{permission}, keywords = #{keywords}, "
            + "sort = #{sort}, visible = #{visible}, builtin = 1, page_id = #{pageId}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restoreBuiltin(@Param("id") Long id, @Param("parentId") Long parentId, @Param("name") String name,
            @Param("icon") String icon, @Param("i18nKey") String i18nKey, @Param("path") String path,
            @Param("module") String module, @Param("menuType") String menuType,
            @Param("permission") String permission, @Param("keywords") String keywords,
            @Param("sort") Integer sort, @Param("visible") Integer visible, @Param("pageId") Long pageId,
            @Param("operator") String operator);

    @Update("UPDATE sys_menu SET deleted = 0, parent_id = #{parentId}, name = #{name}, "
            + "icon = #{icon}, path = #{path}, permission = #{permission}, sort = #{sort}, "
            + "visible = 1, builtin = 0, page_id = #{pageId}, source = 'module', source_id = #{sourceId}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restoreModule(@Param("id") Long id, @Param("parentId") Long parentId, @Param("name") String name,
            @Param("icon") String icon, @Param("path") String path, @Param("permission") String permission,
            @Param("sort") Integer sort, @Param("pageId") Long pageId, @Param("sourceId") Long sourceId,
            @Param("operator") String operator);
}
