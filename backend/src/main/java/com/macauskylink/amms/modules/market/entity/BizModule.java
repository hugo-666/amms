package com.macauskylink.amms.modules.market.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("biz_module")
public class BizModule {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private String code;
    private String name;
    private String description;
    private String icon;
    private String category;
    private Integer version;
    /** draft | published */
    private String status;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
