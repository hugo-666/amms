package com.macauskylink.amms.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "unit-test-secret-0123456789-0123456789-abcdef";

    private static SecurityProperties properties(String secret, Duration accessTtl) {
        SecurityProperties properties = new SecurityProperties();
        properties.getJwt().setSecret(secret);
        properties.getJwt().setAccessTtl(accessTtl);
        return properties;
    }

    @Test
    void createsAndParsesAccessToken() {
        JwtService service = new JwtService(properties(SECRET, Duration.ofMinutes(30)));
        AuthPrincipal principal = new AuthPrincipal(7L, "admin", "macau-skylink", List.of("admin", "engineer"));

        String token = service.createAccessToken(principal);

        assertThat(service.parse(token)).contains(principal);
        assertThat(service.accessTtlSeconds()).isEqualTo(1800);
    }

    @Test
    void rejectsTamperedOrMalformedToken() {
        JwtService service = new JwtService(properties(SECRET, Duration.ofMinutes(30)));
        String token = service.createAccessToken(new AuthPrincipal(1L, "admin", "macau-skylink", List.of("admin")));

        assertThat(service.parse(token + "x")).isEmpty();
        assertThat(service.parse("not-a-jwt")).isEmpty();
        assertThat(service.parse("")).isEmpty();
    }

    @Test
    void rejectsExpiredToken() {
        JwtService service = new JwtService(properties(SECRET, Duration.ofSeconds(-5)));
        String token = service.createAccessToken(new AuthPrincipal(1L, "admin", "macau-skylink", List.of()));

        assertThat(service.parse(token)).isEmpty();
    }

    @Test
    void rejectsSecretShorterThan32Bytes() {
        assertThatThrownBy(() -> new JwtService(properties("too-short", Duration.ofMinutes(30))))
                .isInstanceOf(IllegalStateException.class);
    }
}
