package com.macauskylink.amms.modules.page.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@TableName("sys_menu")
public class SysMenu {

    @TableId(type = IdType.AUTO)
    private Long id;
    private Long tenantId;
    private Long parentId;
    private String code;
    private String name;
    private String i18nKey;
    private String icon;
    private String path;
    private String component;
    private String module;
    /** M 目录 | C 菜单 | F 按钮（按钮级权限资源节点） */
    private String menuType;
    private String permission;
    private String keywords;
    private Integer sort;
    private Integer visible;
    /** 1 内置系统菜单，不可删除 */
    private Integer builtin;
    private Long pageId;
    /** manual | module */
    private String source;
    /** source=module 时指向 biz_module 或 biz_module_component */
    private Long sourceId;
    private String createdBy;
    private String updatedBy;
    @TableLogic
    private Integer deleted;
}
