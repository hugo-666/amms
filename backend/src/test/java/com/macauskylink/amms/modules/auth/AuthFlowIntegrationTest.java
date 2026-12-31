package com.macauskylink.amms.modules.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.modules.auth.service.CaptchaChallenge;
import com.macauskylink.amms.modules.auth.service.CaptchaService;
import com.macauskylink.amms.security.AuthCookies;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 认证全链路集成测试：需要 MySQL 与 Redis（CI 通过 service 容器提供，本地需先启动两者）。
 * 覆盖验证码、登录、/me、刷新令牌旋转、登出、401 JSON 与错误分支。
 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthFlowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CaptchaService captchaService;

    @Test
    void captchaEndpointReturnsPuzzleImages() throws Exception {
        mockMvc.perform(get("/api/v1/auth/captcha"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.captchaId").isNotEmpty())
                .andExpect(jsonPath("$.data.bg", startsWith("data:image/png;base64,")))
                .andExpect(jsonPath("$.data.slider", startsWith("data:image/png;base64,")))
                .andExpect(jsonPath("$.data.y").isNumber());
    }

    @Test
    void protectedEndpointReturnsJson401WithoutToken() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.code").value(401))
                .andExpect(jsonPath("$.message").value("Unauthorized"))
                .andExpect(jsonPath("$.traceId").isNotEmpty());
    }

    @Test
    void loginRefreshMeLogoutFlow() throws Exception {
        CaptchaChallenge challenge = captchaService.issue();

        MvcResult loginResult = login("macau-skylink", "admin", "123456", challenge, 0);
        assertThat(loginResult.getResponse().getStatus()).isEqualTo(200);
        JsonNode loginBody = readJson(loginResult);
        assertThat(loginBody.path("code").asInt()).isZero();
        String accessToken = loginBody.path("data").path("token").asText();
        assertThat(accessToken).isNotBlank();
        assertThat(loginBody.path("data").path("expiresIn").asLong()).isPositive();

        Cookie refreshCookie = loginResult.getResponse().getCookie(AuthCookies.REFRESH_COOKIE);
        assertThat(refreshCookie).isNotNull();
        assertThat(refreshCookie.isHttpOnly()).isTrue();
        assertThat(refreshCookie.getPath()).isEqualTo("/api/v1/auth");
        String setCookie = loginResult.getResponse().getHeader("Set-Cookie");
        assertThat(setCookie).contains("HttpOnly").contains("SameSite=Lax");

        // /auth/me：角色与权限码（admin 拥有全部 16 个权限码）
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + accessToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.username").value("admin"))
                .andExpect(jsonPath("$.data.tenantId").value("macau-skylink"))
                .andExpect(jsonPath("$.data.roles[0]").value("admin"))
                .andExpect(jsonPath("$.data.permissions", hasSize(16)))
                .andExpect(jsonPath("$.data.permissions", hasItem("system:menu:list")))
                .andExpect(jsonPath("$.data.permissions", hasItem("system:role:create")));

        // 刷新：令牌旋转，旧刷新令牌立即失效，新访问令牌可用
        MvcResult refreshResult = mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andReturn();
        String newAccessToken = readJson(refreshResult).path("data").path("token").asText();
        assertThat(newAccessToken).isNotBlank().isNotEqualTo(accessToken);
        Cookie rotatedCookie = refreshResult.getResponse().getCookie(AuthCookies.REFRESH_COOKIE);
        assertThat(rotatedCookie).isNotNull();
        assertThat(rotatedCookie.getValue()).isNotEqualTo(refreshCookie.getValue());

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + newAccessToken))
                .andExpect(status().isOk());

        // 旧刷新令牌重放 → 401
        mockMvc.perform(post("/api/v1/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(AuthErrorCodes.REFRESH_TOKEN_INVALID));

        // 登出撤销刷新令牌并清 Cookie
        MvcResult logoutResult = mockMvc.perform(post("/api/v1/auth/logout").cookie(rotatedCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andReturn();
        Cookie cleared = logoutResult.getResponse().getCookie(AuthCookies.REFRESH_COOKIE);
        assertThat(cleared).isNotNull();
        assertThat(cleared.getMaxAge()).isZero();

        mockMvc.perform(post("/api/v1/auth/refresh").cookie(rotatedCookie))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(AuthErrorCodes.REFRESH_TOKEN_INVALID));

        // 伪造的访问令牌 → 401 JSON
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer forged.token.value"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));
    }

    @Test
    void rejectsBadPasswordWrongSliderAndCaptchaReplay() throws Exception {
        // 滑块落点偏差过大 → 验证码失败，且该验证码被消费
        CaptchaChallenge wrongSlider = captchaService.issue();
        assertError(login("macau-skylink", "admin", "123456", wrongSlider, 40), 400, AuthErrorCodes.CAPTCHA_INVALID);

        // 同一验证码即使再传正确答案也不能复用
        assertError(login("macau-skylink", "admin", "123456", wrongSlider, 0), 400, AuthErrorCodes.CAPTCHA_INVALID);

        // 密码错误
        assertError(login("macau-skylink", "admin", "wrong-password", captchaService.issue(), 0),
                400, AuthErrorCodes.BAD_CREDENTIALS);

        // 租户不存在
        assertError(login("unknown-tenant", "admin", "123456", captchaService.issue(), 0),
                400, AuthErrorCodes.TENANT_UNAVAILABLE);
    }

    @Test
    void returnsPermissionsFromDatabaseRoles() throws Exception {
        CaptchaChallenge engineerChallenge = captchaService.issue();
        MvcResult engineerLogin = login("macau-skylink", "vben", "vben123", engineerChallenge, 0);
        assertThat(engineerLogin.getResponse().getStatus()).isEqualTo(200);
        String engineerToken = readJson(engineerLogin).path("data").path("token").asText();

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles[0]").value("engineer"))
                .andExpect(jsonPath("$.data.permissions", hasSize(2)))
                .andExpect(jsonPath("$.data.permissions", hasItem("system:account:list")))
                .andExpect(jsonPath("$.data.permissions", hasItem("system:role:list")));

        MvcResult observerLogin = login("macau-skylink", "observer", "observer123", captchaService.issue(), 0);
        assertThat(observerLogin.getResponse().getStatus()).isEqualTo(200);
        String observerToken = readJson(observerLogin).path("data").path("token").asText();

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + observerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.roles[0]").value("observer"))
                .andExpect(jsonPath("$.data.permissions", hasSize(0)));
    }

    private MvcResult login(String tenant, String username, String password, CaptchaChallenge challenge, int offset)
            throws Exception {
        int lastX = Math.max(1, challenge.targetX() + offset);
        String captchaToken = "{\"track\":[{\"x\":0,\"t\":0},{\"x\":40,\"t\":90},{\"x\":" + lastX
                + ",\"t\":320}],\"trackWidth\":" + challenge.width() + "}";
        Map<String, Object> payload = new HashMap<>();
        payload.put("tenant", tenant);
        payload.put("username", username);
        payload.put("password", password);
        payload.put("captchaId", challenge.response().captchaId());
        payload.put("captchaToken", captchaToken);
        return mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andReturn();
    }

    private void assertError(MvcResult result, int httpStatus, int code) throws Exception {
        assertThat(result.getResponse().getStatus()).isEqualTo(httpStatus);
        JsonNode body = readJson(result);
        assertThat(body.path("code").asInt()).isEqualTo(code);
        assertThat(body.path("message").asText()).isNotBlank();
    }

    private JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8));
    }
}
