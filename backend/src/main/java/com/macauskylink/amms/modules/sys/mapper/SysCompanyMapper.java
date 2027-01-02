package com.macauskylink.amms.modules.sys.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.sys.entity.SysCompany;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysCompanyMapper extends BaseMapper<SysCompany> {

    @Select("SELECT * FROM sys_company WHERE tenant_id = #{tenantId} AND code = #{code} LIMIT 1")
    SysCompany selectAnyByCode(@Param("tenantId") Long tenantId, @Param("code") String code);

    @Select("SELECT COUNT(*) FROM sys_company WHERE tenant_id = #{tenantId} AND parent_id = #{parentId} AND deleted = 0")
    long countChildren(@Param("tenantId") Long tenantId, @Param("parentId") Long parentId);

    @Select("SELECT COUNT(*) FROM sys_user WHERE company_id = #{companyId} AND deleted = 0")
    long countUsers(@Param("companyId") Long companyId);

    @Update("UPDATE sys_company SET deleted = 0, parent_id = #{parentId}, name = #{name}, name_en = #{nameEn}, "
            + "company_type = #{companyType}, status = #{status}, sort = #{sort}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("parentId") Long parentId, @Param("name") String name,
            @Param("nameEn") String nameEn, @Param("companyType") String companyType,
            @Param("status") Integer status, @Param("sort") Integer sort, @Param("operator") String operator);
}
