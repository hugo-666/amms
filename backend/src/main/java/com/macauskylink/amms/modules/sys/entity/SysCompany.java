package com.macauskylink.amms.modules.sys.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

/** 租户内总部与分子公司组织；同一租户共享数据库，通过 company_id 标记数据归属。 */
@Getter
@Setter
@TableName("sys_company")
public class SysCompany {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private Long parentId;
    private String code;
    private String name;
    private String nameEn;
    /** headquarters | subsidiary | branch */
    private String companyType;
    /** 1 启用 0 停用 */
    private Integer status;
    private Integer sort;
    private String createdBy;
    private LocalDateTime createdAt;
    private String updatedBy;
    private LocalDateTime updatedAt;
    @TableLogic
    private Integer deleted;
}
