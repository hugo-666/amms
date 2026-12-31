package com.macauskylink.amms.security;

import java.time.Duration;
import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 安全相关配置（application.yml 中 amms.security.*）。
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "amms.security")
public class SecurityProperties {

    private Jwt jwt = new Jwt();
    private Cookie cookie = new Cookie();

    @Getter
    @Setter
    public static class Jwt {
        /** HMAC 签名密钥，至少 32 字节 */
        private String secret;
        /** 访问令牌有效期 */
        private Duration accessTtl = Duration.ofMinutes(30);
        /** 刷新令牌有效期 */
        private Duration refreshTtl = Duration.ofDays(7);
    }

    @Getter
    @Setter
    public static class Cookie {
        /** 刷新令牌 Cookie 是否仅 HTTPS 发送；生产走 HTTPS 时应设为 true */
        private boolean secure = false;
    }
}
