package com.macauskylink.amms.modules.page.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.page.entity.WidgetPreset;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface WidgetPresetMapper extends BaseMapper<WidgetPreset> {

    @Select("SELECT * FROM widget_preset WHERE tenant_id = #{tenantId} AND plugin_key = #{pluginKey} "
            + "AND name = #{name} LIMIT 1")
    WidgetPreset selectAnyByKeyAndName(@Param("tenantId") Long tenantId,
            @Param("pluginKey") String pluginKey, @Param("name") String name);

    @Update("UPDATE widget_preset SET deleted = 0, config_json = #{configJson}, sort = #{sort}, "
            + "builtin = 0, updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("configJson") String configJson,
            @Param("sort") Integer sort, @Param("operator") String operator);
}
