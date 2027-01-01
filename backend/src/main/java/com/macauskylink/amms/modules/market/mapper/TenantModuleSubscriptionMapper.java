package com.macauskylink.amms.modules.market.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.market.entity.TenantModuleSubscription;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface TenantModuleSubscriptionMapper extends BaseMapper<TenantModuleSubscription> {

    @Select("SELECT * FROM tenant_module_subscription WHERE tenant_id = #{tenantId} AND module_id = #{moduleId} LIMIT 1")
    TenantModuleSubscription selectAny(@Param("tenantId") Long tenantId, @Param("moduleId") Long moduleId);
}
