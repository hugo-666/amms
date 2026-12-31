package com.macauskylink.amms.modules.sys.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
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
    private String company;
    private String locale;
    private String timezone;
    /** 1 启用 0 停用 */
    private Integer status;
    @TableLogic
    private Integer deleted;
}
