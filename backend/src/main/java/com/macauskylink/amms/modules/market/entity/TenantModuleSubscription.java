package com.macauskylink.amms.modules.market.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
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
    /** 模块授权有效期；endsOn 为 NULL 表示不限期 */
    private LocalDate startsOn;
    private LocalDate endsOn;
    private String subscribedBy;
    @TableLogic
    private Integer deleted;
}
