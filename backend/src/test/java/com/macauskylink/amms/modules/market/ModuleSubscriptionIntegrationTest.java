package com.macauskylink.amms.modules.market;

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

/** 模块中心构建台与订阅启用闭环集成测试（需要 MySQL 与 Redis）。 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ModuleSubscriptionIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @AfterEach
    void cleanup() {
        jdbc.update("DELETE rm FROM sys_role_menu rm JOIN sys_menu m ON m.id = rm.menu_id "
                + "WHERE rm.role_id IN (1, 4) AND m.permission IN "
                + "('maintenance:workorder:list', 'maintenance:approval:list')");
        jdbc.update("DELETE FROM tenant_subscription_component WHERE component_id IN "
                + "(SELECT id FROM biz_module_component WHERE code LIKE 'qa_comp_%')");
        jdbc.update("DELETE FROM tenant_module_subscription WHERE module_id IN "
                + "(SELECT id FROM biz_module WHERE code LIKE 'qa_mod_%')");
        jdbc.update("DELETE FROM sys_page_version WHERE page_id IN "
                + "(SELECT id FROM sys_page WHERE code LIKE 'qa_page_%')");
        jdbc.update("DELETE FROM sys_menu WHERE code LIKE 'qa_page_%' OR code LIKE 'qa_mod_%'");
        jdbc.update("DELETE FROM sys_page WHERE code LIKE 'qa_page_%'");
        jdbc.update("DELETE FROM biz_module_component WHERE code LIKE 'qa_comp_%'");
        jdbc.update("DELETE FROM biz_module WHERE code LIKE 'qa_mod_%'");
    }

    @Test
    void moduleBuilderAndSubscriptionLifecycle() throws Exception {
        String itOpsToken = token("itops", "itops123");
        String adminToken = token("admin", "123456");
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String moduleCode = "qa_mod_" + suffix;
        String pageA = "qa_page_a_" + suffix;
        String pageB = "qa_page_b_" + suffix;

        // Ordinary admin may browse the catalog but cannot build modules or subscribe.
        mockMvc.perform(get("/api/v1/market/modules").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/market/modules")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", "qa_denied", "name", "QA Denied"))))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/market/subscriptions")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("moduleId", 1, "componentIds", List.of(1)))))
                .andExpect(status().isForbidden());

        JsonNode module = data(mockMvc.perform(post("/api/v1/market/modules")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", moduleCode, "name", "QA Module",
                                "icon", "Wrench", "category", "QA"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("draft"))
                .andReturn());
        long moduleId = module.path("id").asLong();

        JsonNode compA = data(mockMvc.perform(post("/api/v1/market/modules/" + moduleId + "/components")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", "qa_comp_a_" + suffix, "name", "QA Component A",
                                "pageCode", pageA, "icon", "ClipboardList",
                                "permission", "maintenance:workorder:list",
                                "layoutJson", "{\"showIndex\":true}", "sort", 1))))
                .andExpect(status().isOk()).andReturn());
        JsonNode compB = data(mockMvc.perform(post("/api/v1/market/modules/" + moduleId + "/components")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("code", "qa_comp_b_" + suffix, "name", "QA Component B",
                                "pageCode", pageB, "icon", "Workflow",
                                "permission", "maintenance:approval:list",
                                "layoutJson", "{\"showIndex\":false}", "sort", 2))))
                .andExpect(status().isOk()).andReturn());
        long compAId = compA.path("id").asLong();
        long compBId = compB.path("id").asLong();

        // Unpublished module cannot be subscribed.
        mockMvc.perform(post("/api/v1/market/subscriptions")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("moduleId", moduleId, "componentIds", List.of(compAId)))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(MarketErrorCodes.MODULE_NOT_PUBLISHED));

        mockMvc.perform(post("/api/v1/market/modules/" + moduleId + "/publish")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("published"))
                .andExpect(jsonPath("$.data.version").value(1));

        // Subscribe with one component: group menu + leaf menu + published page are created.
        mockMvc.perform(post("/api/v1/market/subscriptions")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("moduleId", moduleId, "componentIds", List.of(compAId)))))
                .andExpect(status().isOk());

        JsonNode itOpsTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        // Built-in marketplace menus must stay visible to it_ops (module hub + plugin hub).
        assertThat(itOpsTree.toString()).contains("/project/moduhub");
        assertThat(itOpsTree.toString()).contains("/project/plughub");
        assertThat(itOpsTree.toString()).contains("mod_" + moduleCode);
        assertThat(itOpsTree.toString()).contains("/p/" + pageA);
        assertThat(itOpsTree.toString()).doesNotContain("/p/" + pageB);

        JsonNode pageAData = data(mockMvc.perform(get("/api/v1/pages/" + pageA)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(objectMapper.readTree(pageAData.path("layoutJson").asText())
                .path("showIndex").asBoolean()).isTrue();

        // Subscription grants component permission so admin sees the new menu too.
        JsonNode adminTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(adminTree.toString()).contains("/p/" + pageA);

        // Module-generated menus cannot be edited or deleted through menu management.
        long menuAId = findMenuId(itOpsTree, pageA);
        assertThat(menuAId).isPositive();
        mockMvc.perform(put("/api/v1/system/menus/" + menuAId)
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "Hijacked"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(MarketErrorCodes.MENU_MODULE_MANAGED));
        mockMvc.perform(delete("/api/v1/system/menus/" + menuAId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(MarketErrorCodes.MENU_MODULE_MANAGED));

        // A subscribed component cannot be deleted from the builder.
        mockMvc.perform(delete("/api/v1/market/components/" + compAId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value(MarketErrorCodes.COMPONENT_IN_USE));

        // Update selection: replace A with B.
        mockMvc.perform(post("/api/v1/market/subscriptions")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("moduleId", moduleId, "componentIds", List.of(compBId)))))
                .andExpect(status().isOk());

        JsonNode updatedTree = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(updatedTree.toString()).contains("/p/" + pageB);
        assertThat(updatedTree.toString()).doesNotContain("/p/" + pageA);
        mockMvc.perform(get("/api/v1/pages/" + pageA).header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(get("/api/v1/pages/" + pageB).header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());

        // Unsubscribe removes the group menu and all generated pages.
        mockMvc.perform(delete("/api/v1/market/subscriptions/" + moduleId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
        JsonNode afterUnsubscribe = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk()).andReturn());
        assertThat(afterUnsubscribe.toString()).doesNotContain("mod_" + moduleCode);
        assertThat(afterUnsubscribe.toString()).doesNotContain("/p/" + pageB);
        mockMvc.perform(get("/api/v1/pages/" + pageB).header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isNotFound());

        // Resubscribe after unsubscribe restores generated menu and page.
        mockMvc.perform(post("/api/v1/market/subscriptions")
                        .header("Authorization", "Bearer " + itOpsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("moduleId", moduleId, "componentIds", List.of(compAId)))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/pages/" + pageA).header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/v1/market/subscriptions/" + moduleId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/market/modules/" + moduleId)
                        .header("Authorization", "Bearer " + itOpsToken))
                .andExpect(status().isOk());
    }

    private long findMenuId(JsonNode nodes, String pageCode) {
        for (JsonNode node : nodes) {
            String path = node.path("path").asText("");
            if (path.equals("/p/" + pageCode)) return node.path("id").asLong();
            long nested = findMenuId(node.path("children"), pageCode);
            if (nested > 0) return nested;
        }
        return 0;
    }

    private String token(String username, String password) throws Exception {
        Map<String, Object> payload = new HashMap<>();
        payload.put("tenant", "macau-skylink");
        payload.put("username", username);
        payload.put("password", password);
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk()).andReturn();
        return data(result).path("token").asText();
    }

    private JsonNode data(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
