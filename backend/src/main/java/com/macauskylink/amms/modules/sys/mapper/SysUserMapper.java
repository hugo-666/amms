package com.macauskylink.amms.modules.sys.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysUserMapper extends BaseMapper<SysUser> {

    /** 按租户 + 用户名查询，包含已逻辑删除的行（唯一索引覆盖全部行） */
    @Select("SELECT * FROM sys_user WHERE tenant_id = #{tenantId} AND username = #{username} LIMIT 1")
    SysUser selectAnyByUsername(@Param("tenantId") Long tenantId, @Param("username") String username);

    /** 恢复已逻辑删除的同用户名用户（重置密码与档案字段，供重建复用） */
    @Update("UPDATE sys_user SET deleted = 0, password_hash = #{passwordHash}, nickname = #{nickname}, "
            + "english_name = #{englishName}, employee_no = #{employeeNo}, user_type = #{userType}, "
            + "email = #{email}, phone = #{phone}, account_valid_until = #{accountValidUntil}, "
            + "account_expired = #{accountExpired}, account_locked = #{accountLocked}, "
            + "gender = #{gender}, status = #{status}, department_id = #{departmentId}, remark = #{remark}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("passwordHash") String passwordHash,
            @Param("nickname") String nickname, @Param("englishName") String englishName,
            @Param("employeeNo") String employeeNo, @Param("userType") String userType,
            @Param("email") String email, @Param("phone") String phone,
            @Param("accountValidUntil") java.time.LocalDate accountValidUntil,
            @Param("accountExpired") Integer accountExpired, @Param("accountLocked") Integer accountLocked,
            @Param("gender") String gender,
            @Param("status") Integer status, @Param("departmentId") Long departmentId,
            @Param("remark") String remark, @Param("operator") String operator);

    @Delete("DELETE FROM sys_user_role WHERE user_id = #{userId}")
    int deleteUserRoles(@Param("userId") Long userId);

    @Insert("INSERT INTO sys_user_role (user_id, role_id) VALUES (#{userId}, #{roleId})")
    int insertUserRole(@Param("userId") Long userId, @Param("roleId") Long roleId);

    @Delete("DELETE FROM sys_user_role WHERE user_id IN (SELECT id FROM sys_user WHERE tenant_id = #{tenantId})")
    int deleteUserRolesByTenant(@Param("tenantId") Long tenantId);
}
