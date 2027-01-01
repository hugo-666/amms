package com.macauskylink.amms.modules.market.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.market.entity.BizModuleComponent;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface BizModuleComponentMapper extends BaseMapper<BizModuleComponent> {

    @Select("SELECT * FROM biz_module_component WHERE tenant_id = #{tenantId} AND code = #{code} "
            + "AND module_id = #{moduleId} LIMIT 1")
    BizModuleComponent selectAnyByCode(@Param("tenantId") Long tenantId,
            @Param("moduleId") Long moduleId, @Param("code") String code);

    @Select("SELECT * FROM biz_module_component WHERE tenant_id = #{tenantId} AND page_code = #{pageCode} LIMIT 1")
    BizModuleComponent selectAnyByPageCode(@Param("tenantId") Long tenantId, @Param("pageCode") String pageCode);
}
