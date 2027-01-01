package com.macauskylink.amms.modules.sys;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 用户管理集成测试：需要 MySQL 与 Redis（CI 通过 service 容器提供）。
 * 覆盖权限拦截、分页筛选、部门树、创建/更新/删除、用户名复用恢复与内置账号保护。
 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserManagementIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void cleanup() {
        jdbcTemplate.update(
                "DELETE FROM sys_user_role WHERE user_id IN (SELECT id FROM sys_user WHERE username LIKE 'qa\\_%')");
        jdbcTemplate.update("DELETE FROM sys_user WHERE username LIKE 'qa\\_%'");
    }

    @Test
    void userEndpointsEnforcePermissions() throws Exception {
        mockMvc.perform(get("/api/v1/system/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));

        // observer 无 system:user:list
        String observerToken = token("observer", "observer123");
        mockMvc.perform(get("/api/v1/system/users").header("Authorization", "Bearer " + observerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));

        // it_ops 只有 system:user:list：可读列表与部门树，不能新增
        String itOpsToken = token("itops", "itops123");
        mockMvc.perform(get("/api/v1/system/users").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));
        mockMvc.perform(get("/api/v1/system/users/departments")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createPayload("qa_denied", "Denied", "secret123"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));

        // engineer 也有 system:user:list，只读
        String engineerToken = token("vben", "vben123");
        mockMvc.perform(get("/api/v1/system/users").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/v1/system/users/3").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void listsUsersWithFiltersAndDepartmentTree() throws Exception {
        String adminToken = token("admin", "123456");

        JsonNode page = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("pageSize", "100")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(page.path("total").asLong()).isGreaterThanOrEqualTo(4);

        // 用户名模糊 + 返回部门名与角色码，且绝不返回密码哈希
        JsonNode filtered = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("username", "itops")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(filtered.path("records").size()).isEqualTo(1);
        JsonNode itOps = filtered.path("records").get(0);
        assertThat(itOps.path("username").asText()).isEqualTo("itops");
        assertThat(itOps.path("departmentName").asText()).isEqualTo("IT Operations");
        assertThat(itOps.path("roleCodes").toString()).contains("it_ops");
        assertThat(itOps.has("passwordHash")).isFalse();
        assertThat(itOps.has("password")).isFalse();

        // 部门筛选包含子部门：Information Technology(4) 下含 IT Operations(12) 的 itops
        JsonNode byDepartment = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("departmentId", "4")
                        .param("pageSize", "100")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(byDepartment.path("records").toString()).contains("itops");

        // 用户ID 精确筛选与性别筛选
        JsonNode byId = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("userId", "1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(byId.path("records").size()).isEqualTo(1);
        assertThat(byId.path("records").get(0).path("username").asText()).isEqualTo("admin");
        JsonNode byGender = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("gender", "female")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(byGender.path("records").toString()).contains("observer").doesNotContain("itops");

        // 创建时间范围（含当天）
        JsonNode byDate = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("createdFrom", "2000-01-01")
                        .param("createdTo", "2100-01-01")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(byDate.path("total").asLong()).isGreaterThanOrEqualTo(4);

        // 部门树：根节点含 Information Technology，其子节点含 IT Operations
        JsonNode tree = data(mockMvc.perform(get("/api/v1/system/users/departments")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        JsonNode itDepartment = null;
        for (JsonNode node : tree) {
            if ("Information Technology".equals(node.path("name").asText())) {
                itDepartment = node;
            }
        }
        assertThat(itDepartment).isNotNull();
        assertThat(itDepartment.path("children").toString()).contains("IT Operations");
    }

    @Test
    void createsUpdatesDeletesUserAndRestoresSameUsername() throws Exception {
        String adminToken = token("admin", "123456");
        String username = "qa_u_" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Map<String, Object> createPayload = createPayload(username, "QA User", "qa123456");
        createPayload.put("gender", "female");
        createPayload.put("status", 1);
        createPayload.put("departmentId", 6);
        createPayload.put("remark", "QA remark");
        createPayload.put("roleCodes", List.of("engineer"));
        createPayload.put("englishName", "QA User EN");
        createPayload.put("employeeNo", "S9001");
        createPayload.put("userType", "auditor");
        createPayload.put("email", "qa.user@macauskylink.com");
        createPayload.put("phone", "+853 2888 9001");
        createPayload.put("accountValidUntil", "2027-12-31");
        createPayload.put("accountExpired", 0);
        createPayload.put("accountLocked", 1);

        JsonNode created = data(mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andReturn());
        long userId = created.path("id").asLong();
        assertThat(userId).isPositive();
        assertThat(created.path("username").asText()).isEqualTo(username);
        assertThat(created.path("gender").asText()).isEqualTo("female");
        assertThat(created.path("departmentName").asText()).isEqualTo("Production Planning & Control");
        assertThat(created.path("roleCodes").toString()).contains("engineer");
        assertThat(created.path("createdAt").isNull()).isFalse();
        assertThat(created.path("englishName").asText()).isEqualTo("QA User EN");
        assertThat(created.path("employeeNo").asText()).isEqualTo("S9001");
        assertThat(created.path("userType").asText()).isEqualTo("auditor");
        assertThat(created.path("email").asText()).isEqualTo("qa.user@macauskylink.com");
        assertThat(created.path("phone").asText()).isEqualTo("+853 2888 9001");
        assertThat(created.path("accountValidUntil").asText()).isEqualTo("2027-12-31");
        assertThat(created.path("accountExpired").asInt()).isZero();
        assertThat(created.path("accountLocked").asInt()).isEqualTo(1);
        assertThat(created.path("updatedBy").asText()).isEqualTo("admin");
        assertThat(created.path("updatedAt").isNull()).isFalse();

        // 新用户可以用初始密码登录（engineer 角色）
        String newUserToken = token(username, "qa123456");
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + newUserToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.username").value(username))
                .andExpect(jsonPath("$.data.roles[0]").value("engineer"));

        // 同名用户再次创建 → 409
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(createPayload)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_USERNAME_EXISTS));

        // 非法用户类型 / 邮箱格式 → 400
        Map<String, Object> badType = createPayload("qa_badtype_" + userId, "Bad Type", "qa123456");
        badType.put("userType", "superuser");
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(badType)))
                .andExpect(status().isBadRequest());
        Map<String, Object> badEmail = createPayload("qa_bademail_" + userId, "Bad Email", "qa123456");
        badEmail.put("email", "not-an-email");
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(badEmail)))
                .andExpect(status().isBadRequest());

        // 非法角色码 / 不存在的部门 → 400
        Map<String, Object> badRole = createPayload("qa_badrole_" + userId, "Bad Role", "qa123456");
        badRole.put("roleCodes", List.of("no_such_role"));
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(badRole)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_ROLE_NOT_FOUND));
        Map<String, Object> badDept = createPayload("qa_baddept_" + userId, "Bad Dept", "qa123456");
        badDept.put("departmentId", 99999);
        mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(badDept)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.DEPARTMENT_NOT_FOUND));

        // 更新：改昵称、性别、部门、状态、角色；密码留空不改
        Map<String, Object> updatePayload = new HashMap<>();
        updatePayload.put("nickname", "QA Lead");
        updatePayload.put("englishName", "QA Lead EN");
        updatePayload.put("employeeNo", "S9002");
        updatePayload.put("userType", "administrator");
        updatePayload.put("email", "qa.lead@macauskylink.com");
        updatePayload.put("phone", "+853 2888 9002");
        updatePayload.put("accountValidUntil", "2028-06-30");
        updatePayload.put("accountExpired", 1);
        updatePayload.put("accountLocked", 0);
        updatePayload.put("gender", "male");
        updatePayload.put("status", 0);
        updatePayload.put("departmentId", 7);
        updatePayload.put("remark", "");
        updatePayload.put("roleCodes", List.of("engineer", "observer"));
        JsonNode updated = data(mockMvc.perform(put("/api/v1/system/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(updatePayload)))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(updated.path("nickname").asText()).isEqualTo("QA Lead");
        assertThat(updated.path("gender").asText()).isEqualTo("male");
        assertThat(updated.path("status").asInt()).isZero();
        assertThat(updated.path("departmentName").asText()).isEqualTo("Line Maintenance");
        assertThat(updated.path("roleCodes").size()).isEqualTo(2);
        assertThat(updated.path("englishName").asText()).isEqualTo("QA Lead EN");
        assertThat(updated.path("employeeNo").asText()).isEqualTo("S9002");
        assertThat(updated.path("userType").asText()).isEqualTo("administrator");
        assertThat(updated.path("email").asText()).isEqualTo("qa.lead@macauskylink.com");
        assertThat(updated.path("phone").asText()).isEqualTo("+853 2888 9002");
        assertThat(updated.path("accountValidUntil").asText()).isEqualTo("2028-06-30");
        assertThat(updated.path("accountExpired").asInt()).isEqualTo(1);
        assertThat(updated.path("accountLocked").asInt()).isZero();
        assertThat(updated.path("updatedBy").asText()).isEqualTo("admin");

        // 停用后不能登录
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(loginPayload(username, "qa123456"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(AuthErrorCodes.ACCOUNT_DISABLED));

        // 改密码 + 重新启用后可登录
        updatePayload.put("status", 1);
        updatePayload.put("password", "newpass123");
        mockMvc.perform(put("/api/v1/system/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(updatePayload)))
                .andExpect(status().isOk());
        assertThat(token(username, "newpass123")).isNotBlank();

        // 删除 → 列表查不到；同用户名可再次创建（恢复复用原行）
        mockMvc.perform(delete("/api/v1/system/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));
        JsonNode afterDelete = data(mockMvc.perform(get("/api/v1/system/users")
                        .param("username", username)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(afterDelete.path("total").asLong()).isZero();

        Map<String, Object> recreate = createPayload(username, "QA Reborn", "reborn123");
        JsonNode restored = data(mockMvc.perform(post("/api/v1/system/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(recreate)))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(restored.path("id").asLong()).isEqualTo(userId);
        assertThat(restored.path("nickname").asText()).isEqualTo("QA Reborn");
        assertThat(token(username, "reborn123")).isNotBlank();

        // 不存在的用户
        mockMvc.perform(delete("/api/v1/system/users/999999")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_NOT_FOUND));
    }

    @Test
    void protectsCurrentAccountAndBuiltInAdmin() throws Exception {
        String adminToken = token("admin", "123456");

        // 不能停用自己
        Map<String, Object> disableSelf = new HashMap<>();
        disableSelf.put("nickname", "Administrator");
        disableSelf.put("status", 0);
        disableSelf.put("gender", "male");
        disableSelf.put("roleCodes", List.of("admin"));
        mockMvc.perform(put("/api/v1/system/users/1")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(disableSelf)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_PROTECTED));

        // 不能移除 admin 的内置管理员角色
        Map<String, Object> dropAdminRole = new HashMap<>();
        dropAdminRole.put("nickname", "Administrator");
        dropAdminRole.put("status", 1);
        dropAdminRole.put("gender", "male");
        dropAdminRole.put("roleCodes", List.of("engineer"));
        mockMvc.perform(put("/api/v1/system/users/1")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(dropAdminRole)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_PROTECTED));

        // 不能删除自己 / 内置 admin
        mockMvc.perform(delete("/api/v1/system/users/1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.USER_PROTECTED));
    }

    private Map<String, Object> createPayload(String username, String nickname, String password) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("username", username);
        payload.put("nickname", nickname);
        payload.put("password", password);
        return payload;
    }

    private Map<String, Object> loginPayload(String username, String password) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("tenant", "macau-skylink");
        payload.put("username", username);
        payload.put("password", password);
        return payload;
    }

    private String token(String username, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(loginPayload(username, password))))
                .andExpect(status().isOk())
                .andReturn();
        return data(result).path("token").asText();
    }

    private JsonNode data(MvcResult result) throws Exception {
        return objectMapper
                .readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8))
                .path("data");
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
