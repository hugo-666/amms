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
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * 角色管理集成测试：需要 MySQL 与 Redis（CI 通过 service 容器提供）。
 * 覆盖认证/权限拦截、列表与权限目录、CRUD、参数校验、内置角色与绑定角色保护、
 * 以及权限变更对已签发 JWT 的下一次请求立即生效。
 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleManagementIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void roleEndpointsRequireAuthenticationAndPermissions() throws Exception {
        mockMvc.perform(get("/api/v1/system/roles"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value(401));

        String observerToken = token("observer", "observer123");
        mockMvc.perform(get("/api/v1/system/roles").header("Authorization", "Bearer " + observerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));

        // engineer 只有 system:role:list：能看列表与权限目录，不能增删改
        String engineerToken = token("vben", "vben123");
        mockMvc.perform(get("/api/v1/system/roles").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));
        mockMvc.perform(get("/api/v1/system/roles/permissions").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));

        mockMvc.perform(post("/api/v1/system/roles")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", "qa-temp", "name", "QA Temp", "permissionCodes", List.of()))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
        mockMvc.perform(put("/api/v1/system/roles/3")
                        .header("Authorization", "Bearer " + engineerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "QA Temp", "permissionCodes", List.of()))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
        mockMvc.perform(delete("/api/v1/system/roles/3").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
    }

    @Test
    void listsSeededRolesAndPermissionCatalog() throws Exception {
        String adminToken = token("admin", "123456");

        JsonNode roles = listRoles(adminToken);
        Map<String, JsonNode> byCode = new HashMap<>();
        roles.forEach(role -> byCode.put(role.path("code").asText(), role));
        assertThat(byCode).containsKeys("admin", "engineer", "observer");

        JsonNode admin = byCode.get("admin");
        assertThat(admin.path("builtin").asBoolean()).isTrue();
        assertThat(admin.path("permissionCodes").size()).isEqualTo(23);
        assertThat(admin.path("permissionCodes"))
                .anyMatch(node -> "system:role:create".equals(node.asText()));
        assertThat(admin.path("userCount").asLong()).isEqualTo(1);

        JsonNode engineer = byCode.get("engineer");
        assertThat(engineer.path("builtin").asBoolean()).isFalse();
        assertThat(engineer.path("permissionCodes").size()).isEqualTo(2);
        assertThat(engineer.path("userCount").asLong()).isEqualTo(1);

        mockMvc.perform(get("/api/v1/system/roles/permissions").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andExpect(jsonPath("$.data.length()").value(36))
                .andExpect(jsonPath("$.data[0].code").value("system:user:list"));
    }

    @Test
    void permissionTreeExposesDirectoryMenuButtonHierarchy() throws Exception {
        String adminToken = token("admin", "123456");
        String engineerToken = token("vben", "vben123");
        String observerToken = token("observer", "observer123");

        mockMvc.perform(get("/api/v1/system/roles/permission-tree").header("Authorization", "Bearer " + observerToken))
                .andExpect(status().isForbidden());

        // engineer 持有 system:role:list，可读资源树用于授权界面
        mockMvc.perform(get("/api/v1/system/roles/permission-tree").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk());

        MvcResult result = mockMvc
                .perform(get("/api/v1/system/roles/permission-tree").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                // 根节点：workbench / system / market / about / reserved（隐藏目录）
                .andExpect(jsonPath("$.data.length()").value(5))
                .andExpect(jsonPath("$.data[0].menuType").value("C"))
                .andExpect(jsonPath("$.data[1].menuType").value("M"))
                .andExpect(jsonPath("$.data[4].code").value("reserved"))
                .andExpect(jsonPath("$.data[4].menuType").value("M"))
                .andReturn();
        JsonNode tree = objectMapper.readTree(result.getResponse().getContentAsString(StandardCharsets.UTF_8))
                .path("data");

        JsonNode system = findChild(tree, "system");
        assertThat(system).isNotNull();
        // 系统管理子菜单（含 V8 权限管理，按 sort 排序）
        List<String> systemChildCodes = new java.util.ArrayList<>();
        system.path("children").forEach(child -> systemChildCodes.add(child.path("code").asText()));
        assertThat(systemChildCodes).containsExactly(
                "user", "role", "menu", "permission", "department",
                "company", "dictionary", "workflow", "job", "page", "log");

        // 用户管理：C 菜单挂 3 个 F 按钮码
        JsonNode user = findChild(system.path("children"), "user");
        assertThat(user.path("menuType").asText()).isEqualTo("C");
        assertThat(user.path("permission").asText()).isEqualTo("system:user:list");
        JsonNode userButtons = user.path("children");
        assertThat(userButtons.size()).isEqualTo(3);
        List<String> userButtonPerms = new java.util.ArrayList<>();
        userButtons.forEach(node -> {
            assertThat(node.path("menuType").asText()).isEqualTo("F");
            userButtonPerms.add(node.path("permission").asText());
        });
        assertThat(userButtonPerms).containsExactlyInAnyOrder(
                "system:user:create", "system:user:update", "system:user:delete");

        // 菜单管理挂 list/create/delete 按钮（update 是菜单自身访问权，不重复建 F）
        JsonNode menuNode = findChild(system.path("children"), "menu");
        List<String> menuButtonPerms = new java.util.ArrayList<>();
        menuNode.path("children").forEach(node -> menuButtonPerms.add(node.path("permission").asText()));
        assertThat(menuButtonPerms).containsExactlyInAnyOrder(
                "system:menu:list", "system:menu:create", "system:menu:delete");

        // 预留目录收纳尚无宿主页面的 maintenance / mro 码
        JsonNode reserved = findChild(tree, "reserved");
        List<String> reservedPerms = new java.util.ArrayList<>();
        reserved.path("children").forEach(node -> reservedPerms.add(node.path("permission").asText()));
        assertThat(reservedPerms).containsExactlyInAnyOrder(
                "maintenance:workorder:list", "maintenance:approval:list",
                "mro:release:list", "mro:stock:list");
    }

    private JsonNode findChild(JsonNode nodes, String code) {
        for (JsonNode node : nodes) {
            if (code.equals(node.path("code").asText())) return node;
        }
        return null;
    }

    @Test
    void createsUpdatesAndDeletesRole() throws Exception {
        String adminToken = token("admin", "123456");
        String code = "qa" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        List<String> initialPermissions = List.of("system:role:list", "system:user:list");
        Long createdId = null;
        try {
            MvcResult createResult = mockMvc.perform(post("/api/v1/system/roles")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "code", code, "name", "QA Planner", "permissionCodes", initialPermissions))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.code").value(0))
                    .andExpect(jsonPath("$.data.code").value(code))
                    .andExpect(jsonPath("$.data.name").value("QA Planner"))
                    .andExpect(jsonPath("$.data.builtin").value(false))
                    .andExpect(jsonPath("$.data.userCount").value(0))
                    .andExpect(jsonPath("$.data.permissionCodes.length()").value(2))
                    .andReturn();
            JsonNode created = data(createResult);
            createdId = created.path("id").asLong();
            assertThat(createdId).isPositive();

            // 重复角色码 → 409
            mockMvc.perform(post("/api/v1/system/roles")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("code", code, "name", "Duplicate", "permissionCodes", List.of()))))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_CODE_EXISTS));

            // 更新名称与权限集合
            mockMvc.perform(put("/api/v1/system/roles/" + createdId)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("name", "QA Planner 2", "permissionCodes", List.of("system:role:list")))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.name").value("QA Planner 2"))
                    .andExpect(jsonPath("$.data.permissionCodes.length()").value(1))
                    .andExpect(jsonPath("$.data.permissionCodes[0]").value("system:role:list"));

            // 删除
            mockMvc.perform(delete("/api/v1/system/roles/" + createdId)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.code").value(0));
            createdId = null;

            assertThat(listRoles(adminToken).findValuesAsText("code")).doesNotContain(code);

            // 删除后不存在 → 404
            mockMvc.perform(delete("/api/v1/system/roles/" + created.path("id").asLong())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_NOT_FOUND));

            // 同码重建：恢复已逻辑删除的行而不是触发唯一键冲突
            MvcResult recreateResult = mockMvc.perform(post("/api/v1/system/roles")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "code", code, "name", "QA Reborn", "permissionCodes", List.of("system:role:list")))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.code").value(0))
                    .andExpect(jsonPath("$.data.code").value(code))
                    .andExpect(jsonPath("$.data.name").value("QA Reborn"))
                    .andExpect(jsonPath("$.data.builtin").value(false))
                    .andExpect(jsonPath("$.data.permissionCodes.length()").value(1))
                    .andReturn();
            createdId = data(recreateResult).path("id").asLong();
        } finally {
            if (createdId != null) {
                mockMvc.perform(delete("/api/v1/system/roles/" + createdId)
                        .header("Authorization", "Bearer " + adminToken));
            }
        }
    }

    @Test
    void rejectsInvalidInputAndProtectedRoles() throws Exception {
        String adminToken = token("admin", "123456");
        long adminRoleId = findRole(adminToken, "admin").path("id").asLong();
        long engineerRoleId = findRole(adminToken, "engineer").path("id").asLong();

        // 内置 admin 角色不可修改、不可删除
        mockMvc.perform(put("/api/v1/system/roles/" + adminRoleId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "Hacked", "permissionCodes", List.of()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_BUILTIN));
        mockMvc.perform(delete("/api/v1/system/roles/" + adminRoleId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_BUILTIN));

        // 仍被用户绑定的角色不可删除
        mockMvc.perform(delete("/api/v1/system/roles/" + engineerRoleId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_IN_USE));

        // 角色码格式非法 → 400 参数校验
        mockMvc.perform(post("/api/v1/system/roles")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", "Bad Code", "name", "Bad", "permissionCodes", List.of()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(400));

        // 不存在的权限码 → 400
        mockMvc.perform(post("/api/v1/system/roles")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "code", "qa-bad-perm", "name", "Bad Perm", "permissionCodes", List.of("no:such:perm")))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.PERMISSION_NOT_FOUND));

        // 不存在的角色 → 404
        mockMvc.perform(put("/api/v1/system/roles/999999")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "Ghost", "permissionCodes", List.of()))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(SysErrorCodes.ROLE_NOT_FOUND));
    }

    @Test
    void permissionChangesTakeEffectOnNextRequest() throws Exception {
        String adminToken = token("admin", "123456");
        String engineerToken = token("vben", "vben123");
        JsonNode engineer = findRole(adminToken, "engineer");
        long engineerId = engineer.path("id").asLong();
        String engineerName = engineer.path("name").asText();
        try {
            mockMvc.perform(put("/api/v1/system/roles/" + engineerId)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("name", engineerName, "permissionCodes", List.of("system:user:list")))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.permissionCodes.length()").value(1));

            // 已签发的 engineer 令牌不变，但权限按库实时加载 → 下一次请求即 403
            mockMvc.perform(get("/api/v1/system/roles").header("Authorization", "Bearer " + engineerToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value(403));
        } finally {
            mockMvc.perform(put("/api/v1/system/roles/" + engineerId)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "name", engineerName,
                                    "permissionCodes", List.of("system:user:list", "system:role:list")))))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(get("/api/v1/system/roles").header("Authorization", "Bearer " + engineerToken))
                .andExpect(status().isOk());
    }

    private JsonNode listRoles(String adminToken) throws Exception {
        MvcResult result = mockMvc.perform(get("/api/v1/system/roles")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0))
                .andReturn();
        return data(result);
    }

    private JsonNode findRole(String adminToken, String code) throws Exception {
        for (JsonNode role : listRoles(adminToken)) {
            if (code.equals(role.path("code").asText())) {
                return role;
            }
        }
        throw new AssertionError("Role not found: " + code);
    }

    private String token(String username, String password) throws Exception {
        Map<String, Object> payload = new HashMap<>();
        payload.put("tenant", "macau-skylink");
        payload.put("username", username);
        payload.put("password", password);
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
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
