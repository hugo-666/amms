package com.macauskylink.amms.modules.sys.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import java.util.List;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

@Mapper
public interface SysRoleMapper extends BaseMapper<SysRole> {

    /** 用户已绑定的角色码（逻辑删除的角色不返回） */
    @Select("SELECT r.code FROM sys_role r "
            + "JOIN sys_user_role ur ON ur.role_id = r.id "
            + "WHERE ur.user_id = #{userId} AND r.deleted = 0 ORDER BY r.id")
    List<String> selectCodesByUserId(@Param("userId") Long userId);

    /** 用户已绑定角色的 码 -> 名称 映射（角色码唯一，故可按码组装） */
    @Select("SELECT r.code AS code, r.name AS name FROM sys_role r "
            + "JOIN sys_user_role ur ON ur.role_id = r.id "
            + "WHERE ur.user_id = #{userId} AND r.deleted = 0 ORDER BY r.id")
    List<java.util.Map<String, Object>> selectCodeNameByUserId(@Param("userId") Long userId);

    /** 批量查询多个用户绑定的角色码，行键为 userId / code，按角色 id 排序 */
    @Select("<script>SELECT ur.user_id AS userId, r.code AS code FROM sys_user_role ur "
            + "JOIN sys_role r ON r.id = ur.role_id AND r.deleted = 0 "
            + "WHERE ur.user_id IN <foreach collection='userIds' item='uid' open='(' separator=',' close=')'>#{uid}</foreach> "
            + "ORDER BY r.id</script>")
    List<java.util.Map<String, Object>> selectCodesByUserIds(@Param("userIds") List<Long> userIds);

    /** 用户通过角色获得的权限码（来自角色授权的菜单/按钮节点，去重） */
    @Select("SELECT DISTINCT m.permission FROM sys_role_menu rm "
            + "JOIN sys_menu m ON m.id = rm.menu_id AND m.deleted = 0 AND m.permission IS NOT NULL "
            + "JOIN sys_user_role ur ON ur.role_id = rm.role_id "
            + "JOIN sys_role r ON r.id = ur.role_id AND r.deleted = 0 "
            + "WHERE ur.user_id = #{userId} ORDER BY m.permission")
    List<String> selectPermissionCodesByUserId(@Param("userId") Long userId);

    /** 角色已授权的菜单/按钮对应的权限码 */
    @Select("SELECT DISTINCT m.permission FROM sys_role_menu rm "
            + "JOIN sys_menu m ON m.id = rm.menu_id AND m.deleted = 0 AND m.permission IS NOT NULL "
            + "WHERE rm.role_id = #{roleId} ORDER BY m.permission")
    List<String> selectPermissionCodesByRoleId(@Param("roleId") Long roleId);

    /** 角色绑定的有效用户数 */
    @Select("SELECT COUNT(*) FROM sys_user_role ur "
            + "JOIN sys_user u ON u.id = ur.user_id AND u.deleted = 0 "
            + "WHERE ur.role_id = #{roleId}")
    long countUsersByRoleId(@Param("roleId") Long roleId);

    /** 按租户 + 角色码查询，包含已逻辑删除的行（唯一索引覆盖全部行） */
    @Select("SELECT * FROM sys_role WHERE tenant_id = #{tenantId} AND code = #{code} LIMIT 1")
    SysRole selectAnyByCode(@Param("tenantId") Long tenantId, @Param("code") String code);

    /** 恢复已逻辑删除的同码角色（重置名称与审计字段） */
    @Update("UPDATE sys_role SET deleted = 0, builtin = 0, name = #{name}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restore(@Param("id") Long id, @Param("name") String name, @Param("operator") String operator);

    /** 恢复已逻辑删除的内置角色（租户初始化基线复制） */
    @Update("UPDATE sys_role SET deleted = 0, builtin = 1, name = #{name}, "
            + "updated_by = #{operator}, updated_at = CURRENT_TIMESTAMP WHERE id = #{id}")
    int restoreBuiltin(@Param("id") Long id, @Param("name") String name, @Param("operator") String operator);

    /** 角色已授权的菜单/按钮节点 ID（租户初始化基线复制） */
    @Select("SELECT menu_id FROM sys_role_menu WHERE role_id = #{roleId}")
    List<Long> selectMenuIdsByRoleId(@Param("roleId") Long roleId);

    @Delete("DELETE FROM sys_role_menu WHERE role_id IN (SELECT id FROM sys_role WHERE tenant_id = #{tenantId})")
    int deleteRoleMenusByTenant(@Param("tenantId") Long tenantId);

    @Insert("INSERT INTO sys_role_menu (role_id, menu_id) VALUES (#{roleId}, #{menuId})")
    int insertRoleMenu(@Param("roleId") Long roleId, @Param("menuId") Long menuId);

    @Delete("DELETE FROM sys_role_menu WHERE role_id = #{roleId}")
    int deleteRoleMenus(@Param("roleId") Long roleId);
}
