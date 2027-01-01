package com.macauskylink.amms.modules.page.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_page")
public class SysPage {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private String code;
    private String name;
    /** placeholder | schema | static */
    private String renderMode;
    private String layoutJson;
    private Integer version;
    /** draft | published */
    private String status;
    private String publishedLayoutJson;
    private Integer publishedVersion;
    private String permission;
    private Long menuId;
    /** 1 内置静态页面，不可切换为 schema */
    private Integer builtin;
    /** manual | module */
    private String source;
    private Long sourceId;
    private Long moduleId;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
