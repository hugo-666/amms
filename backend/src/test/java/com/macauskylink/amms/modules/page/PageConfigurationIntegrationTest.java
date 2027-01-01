package com.macauskylink.amms.modules.page;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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

/** 页面配置与 IT 运维权限域集成测试（需要 MySQL 与 Redis）。 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PageConfigurationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void pageDesignIsRestrictedToItOps() throws Exception {
        String adminToken = token("admin", "123456");
        String itOpsToken = token("itops", "itops123");

        // Ordinary administrator can read but cannot design/publish/manage presets or menus.
        mockMvc.perform(get("/api/v1/system/pages").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value(403));
        mockMvc.perform(get("/api/v1/widget/presets").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/system/menus/all").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // it_ops owns the page configuration domain.
        mockMvc.perform(get("/api/v1/system/pages").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(0));
        mockMvc.perform(get("/api/v1/widget/presets").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(3));
        mockMvc.perform(get("/api/v1/system/menus/all").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
    }

    @Test
    void menuTreeIsFilteredByPermissions() throws Exception {
        String observerToken = token("observer", "observer123");
        String adminToken = token("admin", "123456");
        JsonNode observerTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + observerToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(observerTree.toString()).doesNotContain("system:user:list");
        assertThat(observerTree.toString()).contains("workbench");

        JsonNode adminTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(adminTree.toString()).contains("/system/user");
        assertThat(adminTree.toString()).doesNotContain("/system/page");

        String itOpsToken = token("itops", "itops123");
        JsonNode itOpsTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(itOpsTree.toString()).contains("/system/page");
        assertThat(itOpsTree.toString()).contains("/system/menu");
    }

    @Test
    void menuPageDraftPublishAndRollbackLifecycle() throws Exception {
        String itOpsToken = token("itops", "itops123");
        String code = "qa_page_" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);

        JsonNode created = data(mockMvc.perform(post("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", code, "name", "QA Page", "icon", "Table",
                                "permission", "system:page:list", "sort", 99))))
                .andExpect(status().isOk()).andReturn());
        assertThat(created.path("path").asText()).isEqualTo("/p/" + code);
        long pageId = created.path("pageId").asLong();
        assertThat(pageId).isPositive();

        // New page starts unpublished: runtime must not serve draft content.
        mockMvc.perform(get("/api/v1/pages/" + code).header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value(PageErrorCodes.PAGE_NOT_PUBLISHED));

        String v1 = "{\"items\":[{\"key\":\"table\",\"rules\":{\"showIndex\":true,\"bordered\":true}}]}";
        mockMvc.perform(put("/api/v1/system/pages/" + pageId + "/draft")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("layoutJson", v1, "changeNote", "Initial layout"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.version").value(1));

        mockMvc.perform(post("/api/v1/system/pages/" + pageId + "/publish")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("changeNote", "Release v1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.publishedVersion").value(1));

        JsonNode runtime = data(mockMvc.perform(get("/api/v1/pages/" + code)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(runtime.path("layoutJson").asText()).isEqualTo(v1);

        String v2 = "{\"items\":[{\"key\":\"table\",\"rules\":{\"showIndex\":false,\"striped\":true}}]}";
        mockMvc.perform(put("/api/v1/system/pages/" + pageId + "/draft")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("layoutJson", v2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.version").value(2));
        // Published layout remains v1 until publish is called.
        assertThat(data(mockMvc.perform(get("/api/v1/pages/" + code)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn()).path("layoutJson").asText()).isEqualTo(v1);

        mockMvc.perform(post("/api/v1/system/pages/" + pageId + "/publish")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.publishedVersion").value(2));

        mockMvc.perform(post("/api/v1/system/pages/" + pageId + "/rollback/1")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.publishedVersion").value(3));
        assertThat(data(mockMvc.perform(get("/api/v1/pages/" + code)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn()).path("layoutJson").asText()).isEqualTo(v1);

        JsonNode versions = data(mockMvc.perform(get("/api/v1/system/pages/" + pageId + "/versions")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(versions.size()).isEqualTo(3);
        assertThat(versions.get(0).path("status").asText()).isEqualTo("rolled_back");

        long menuId = created.path("id").asLong();
        mockMvc.perform(delete("/api/v1/system/menus/" + menuId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
    }

    @Test
    void builtInMenusAndPresetsAreProtectedAndPermissionCanBeUpdated() throws Exception {
        String itOpsToken = token("itops", "itops123");
        mockMvc.perform(delete("/api/v1/system/menus/3").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(PageErrorCodes.MENU_BUILTIN));
        mockMvc.perform(delete("/api/v1/widget/presets/1").header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(PageErrorCodes.PRESET_BUILTIN));
        mockMvc.perform(put("/api/v1/system/menus/3")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "User Management", "permission", "system:user:list"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.permission").value("system:user:list"));

        JsonNode created = data(mockMvc.perform(post("/api/v1/widget/presets")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("pluginKey", "table", "name", "QA Preset",
                                "configJson", "{\"showIndex\":true}", "sort", 9))))
                .andExpect(status().isOk()).andReturn());
        mockMvc.perform(delete("/api/v1/widget/presets/" + created.path("id").asLong())
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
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
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
