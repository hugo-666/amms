package com.macauskylink.amms.common.exception;

import org.springframework.http.HttpStatus;

/**
 * 业务异常：由 GlobalExceptionHandler 转换为统一错误响应。
 * 默认 HTTP 400；认证类失败使用 {@link #unauthorized(int, String)} 返回 401。
 */
public class BusinessException extends RuntimeException {

    private final int code;
    private final HttpStatus status;

    public BusinessException(int code, String message) {
        this(code, message, HttpStatus.BAD_REQUEST);
    }

    public BusinessException(String message) {
        this(400, message, HttpStatus.BAD_REQUEST);
    }

    public BusinessException(int code, String message, HttpStatus status) {
        super(message);
        this.code = code;
        this.status = status;
    }

    public static BusinessException unauthorized(int code, String message) {
        return new BusinessException(code, message, HttpStatus.UNAUTHORIZED);
    }

    public static BusinessException notFound(int code, String message) {
        return new BusinessException(code, message, HttpStatus.NOT_FOUND);
    }

    public static BusinessException conflict(int code, String message) {
        return new BusinessException(code, message, HttpStatus.CONFLICT);
    }

    public int getCode() {
        return code;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
