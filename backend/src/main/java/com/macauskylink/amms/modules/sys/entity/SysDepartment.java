package com.macauskylink.amms.modules.sys.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_department")
public class SysDepartment {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    /** 父部门 ID；NULL 为根部门 */
    private Long parentId;
    private String name;
    private Integer sort;
    /** 1 启用 0 停用 */
    private Integer status;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
