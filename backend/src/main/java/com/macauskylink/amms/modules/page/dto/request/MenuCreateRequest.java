package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 新建菜单：后端同时创建一条 placeholder 页面并生成 /p/{code} 路由。 */
public record MenuCreateRequest(
        @NotBlank @Size(max = 64) String code,
        @NotBlank @Size(max = 128) String name,
        Long parentId,
        @Size(max = 64) String icon,
        @Size(max = 64) String i18nKey,
        @Size(max = 128) String permission,
        @Size(max = 255) String keywords,
        Integer sort,
        Integer visible) {
}
