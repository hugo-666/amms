package com.macauskylink.amms.modules.sys.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysTenantMapper extends BaseMapper<SysTenant> {

    /** 按租户码查询，包含已逻辑删除的行（唯一索引覆盖全部行） */
    @Select("SELECT * FROM sys_tenant WHERE code = #{code} LIMIT 1")
    SysTenant selectAnyByCode(@Param("code") String code);

    @Update("UPDATE sys_tenant SET deleted = 0, status = #{status}, name = #{name} WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("name") String name, @Param("status") Integer status);
}
