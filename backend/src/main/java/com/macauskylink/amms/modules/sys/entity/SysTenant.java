package com.macauskylink.amms.modules.sys.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_tenant")
public class SysTenant {

    @TableId(type = IdType.AUTO)
    private Long id;
    private String code;
    private String name;
    /** 英文名称 */
    private String nameEn;
    /** 使用授权有效期；licenseEnd 为 NULL 表示不限期 */
    private LocalDate licenseStart;
    private LocalDate licenseEnd;
    /** 1 启用 0 停用 */
    private Integer status;
    private java.time.LocalDateTime createdAt;
    @TableLogic
    private Integer deleted;
}
