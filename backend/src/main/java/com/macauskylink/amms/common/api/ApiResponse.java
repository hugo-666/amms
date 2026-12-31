package com.macauskylink.amms.common.api;

import org.slf4j.MDC;

/**
 * 统一响应体：{ code, message, data, traceId }。
 * code = 0 表示成功；非 0 为业务错误码，traceId 取自日志 MDC（由 TraceIdFilter 写入）。
 */
public record ApiResponse<T>(int code, String message, T data, String traceId) {

    public static final int SUCCESS_CODE = 0;
    private static final String TRACE_ID_KEY = "traceId";

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(SUCCESS_CODE, "ok", data, currentTraceId());
    }

    public static ApiResponse<Void> ok() {
        return ok(null);
    }

    public static <T> ApiResponse<T> fail(int code, String message) {
        return new ApiResponse<>(code, message, null, currentTraceId());
    }

    private static String currentTraceId() {
        String traceId = MDC.get(TRACE_ID_KEY);
        return traceId == null ? "" : traceId;
    }
}
