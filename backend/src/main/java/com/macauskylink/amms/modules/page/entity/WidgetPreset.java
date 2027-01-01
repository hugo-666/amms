package com.macauskylink.amms.modules.page.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("widget_preset")
public class WidgetPreset {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private String pluginKey;
    private String name;
    private String configJson;
    private Long queryId;
    private Integer builtin;
    private Integer sort;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
