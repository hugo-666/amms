package com.macauskylink.amms.modules.market.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("biz_module_component")
public class BizModuleComponent {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private Long moduleId;
    private String code;
    private String name;
    private String pageCode;
    private String icon;
    private String permission;
    private String layoutJson;
    private Integer sort;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
