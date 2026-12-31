package com.macauskylink.amms.common.api;

import java.util.List;

/**
 * 分页响应：{ records, total, page, size }，page 从 1 开始。
 */
public record PageResult<T>(List<T> records, long total, long page, long size) {

    public static <T> PageResult<T> of(List<T> records, long total, long page, long size) {
        return new PageResult<>(records == null ? List.of() : records, total, page, size);
    }
}
