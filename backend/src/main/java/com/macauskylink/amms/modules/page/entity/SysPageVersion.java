package com.macauskylink.amms.modules.page.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_page_version")
public class SysPageVersion {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private Long pageId;
    private Integer version;
    private String layoutJson;
    /** published | rolled_back */
    private String status;
    private String operator;
    private String changeNote;
    private LocalDateTime createdAt;
}
