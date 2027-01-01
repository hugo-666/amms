package com.macauskylink.amms.modules.sys.dto.request;

/** 用户列表查询条件（agent 端参数由控制器逐项绑定后组装）。 */
public record UserQuery(
        String username,
        Long userId,
        String gender,
        Integer status,
        String remark,
        String createdFrom,
        String createdTo,
        Long departmentId,
        long page,
        long pageSize) {
}
