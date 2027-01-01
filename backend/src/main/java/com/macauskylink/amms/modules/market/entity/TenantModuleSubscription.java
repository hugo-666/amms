package com.macauskylink.amms.modules.market.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("tenant_module_subscription")
public class TenantModuleSubscription {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private Long moduleId;
    private Integer moduleVersion;
    /** active | inactive */
    private String status;
    private String subscribedBy;
    @TableLogic
    private Integer deleted;
}
