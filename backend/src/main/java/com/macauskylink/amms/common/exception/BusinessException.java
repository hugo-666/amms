package com.macauskylink.amms.common.exception;

/**
 * 业务异常：由 GlobalExceptionHandler 转换为统一错误响应（HTTP 400）。
 */
public class BusinessException extends RuntimeException {

    private final int code;

    public BusinessException(int code, String message) {
        super(message);
        this.code = code;
    }

    public BusinessException(String message) {
        this(400, message);
    }

    public int getCode() {
        return code;
    }
}
