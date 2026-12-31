package com.macauskylink.amms.modules.sys.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import java.util.List;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface SysRoleMapper extends BaseMapper<SysRole> {

    /** 用户已绑定的角色码（逻辑删除的角色不返回） */
    @Select("SELECT r.code FROM sys_role r "
            + "JOIN sys_user_role ur ON ur.role_id = r.id "
            + "WHERE ur.user_id = #{userId} AND r.deleted = 0 ORDER BY r.id")
    List<String> selectCodesByUserId(@Param("userId") Long userId);

    /** 用户通过角色获得的权限码（去重） */
    @Select("SELECT DISTINCT p.code FROM sys_permission p "
            + "JOIN sys_role_permission rp ON rp.permission_id = p.id "
            + "JOIN sys_user_role ur ON ur.role_id = rp.role_id "
            + "JOIN sys_role r ON r.id = ur.role_id AND r.deleted = 0 "
            + "WHERE ur.user_id = #{userId} AND p.deleted = 0 ORDER BY p.code")
    List<String> selectPermissionCodesByUserId(@Param("userId") Long userId);
}
