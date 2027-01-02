package com.macauskylink.amms.modules.sys.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_user")
public class SysUser {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private String username;
    /** BCrypt 哈希，绝不返回给前端 */
    private String passwordHash;
    private String nickname;
    /** 英文名（英文界面显示） */
    private String englishName;
    /** 员工号 */
    private String employeeNo;
    /** general | auditor | administrator */
    private String userType;
    /** 邮箱 */
    private String email;
    /** 手机号 */
    private String phone;
    /** 账号有效期 */
    private LocalDate accountValidUntil;
    /** 账户过期：1 是 0 否 */
    private Integer accountExpired;
    /** 账号锁定：1 是 0 否 */
    private Integer accountLocked;
    /** 所属部门 ID（sys_department.id） */
    private Long departmentId;
    /** 所属公司 ID（sys_company.id） */
    private Long companyId;
    /** male | female | unknown */
    private String gender;
    /** 备注 */
    private String remark;
    private String company;
    private String locale;
    private String timezone;
    /** 1 启用 0 停用 */
    private Integer status;
    private String createdBy;
    private LocalDateTime createdAt;
    private String updatedBy;
    private LocalDateTime updatedAt;
    @TableLogic
    private Integer deleted;
}
