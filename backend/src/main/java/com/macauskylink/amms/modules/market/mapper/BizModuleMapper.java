package com.macauskylink.amms.modules.market.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.market.entity.BizModule;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface BizModuleMapper extends BaseMapper<BizModule> {

    @Select("SELECT * FROM biz_module WHERE tenant_id = #{tenantId} AND code = #{code} LIMIT 1")
    BizModule selectAnyByCode(@Param("tenantId") Long tenantId, @Param("code") String code);
}
