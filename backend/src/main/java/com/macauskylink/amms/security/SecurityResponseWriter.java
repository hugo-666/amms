package com.macauskylink.amms.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.common.api.ApiResponse;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.MediaType;

/**
 * 在 Spring Security 过滤器层直接输出统一响应体，确保 401/403 也是 ApiResponse JSON。
 */
final class SecurityResponseWriter {

    private SecurityResponseWriter() {
    }

    static void write(
            HttpServletResponse response, ObjectMapper objectMapper, int httpStatus, int code, String message)
            throws IOException {
        response.setStatus(httpStatus);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), ApiResponse.fail(code, message));
    }
}
