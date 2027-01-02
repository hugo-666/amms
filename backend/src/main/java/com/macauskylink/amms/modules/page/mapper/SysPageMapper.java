package com.macauskylink.amms.modules.page.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.page.entity.SysPage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysPageMapper extends BaseMapper<SysPage> {

    @Select("SELECT * FROM sys_page WHERE tenant_id = #{tenantId} AND code = #{code} LIMIT 1")
    SysPage selectAnyByCode(@Param("tenantId") Long tenantId, @Param("code") String code);

    @Update("UPDATE sys_page SET deleted = 0, name = #{name}, render_mode = #{renderMode}, "
            + "permission = #{permission}, menu_id = #{menuId}, builtin = 0, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("name") String name, @Param("renderMode") String renderMode,
            @Param("permission") String permission, @Param("menuId") Long menuId,
            @Param("operator") String operator);

    /** 恢复已逻辑删除的内置静态页面（租户初始化基线复制） */
    @Update("UPDATE sys_page SET deleted = 0, name = #{name}, render_mode = #{renderMode}, "
            + "version = #{version}, status = #{status}, published_version = #{publishedVersion}, "
            + "permission = #{permission}, menu_id = #{menuId}, builtin = 1, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restoreBuiltin(@Param("id") Long id, @Param("name") String name, @Param("renderMode") String renderMode,
            @Param("version") Integer version, @Param("status") String status,
            @Param("publishedVersion") Integer publishedVersion, @Param("permission") String permission,
            @Param("menuId") Long menuId, @Param("operator") String operator);

    @Update("UPDATE sys_page SET deleted = 0, name = #{name}, render_mode = 'schema', "
            + "layout_json = #{layoutJson}, version = 1, status = 'published', "
            + "published_layout_json = #{layoutJson}, published_version = 1, "
            + "permission = #{permission}, menu_id = #{menuId}, source = 'module', "
            + "source_id = #{sourceId}, module_id = #{moduleId}, builtin = 0, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restoreModule(@Param("id") Long id, @Param("name") String name, @Param("layoutJson") String layoutJson,
            @Param("permission") String permission, @Param("menuId") Long menuId,
            @Param("sourceId") Long sourceId, @Param("moduleId") Long moduleId,
            @Param("operator") String operator);
}
