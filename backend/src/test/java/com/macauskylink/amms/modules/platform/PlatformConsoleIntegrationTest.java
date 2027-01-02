package com.macauskylink.amms.modules.platform;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.market.entity.BizModule;
import com.macauskylink.amms.modules.market.entity.BizModuleComponent;
import com.macauskylink.amms.modules.market.entity.TenantModuleSubscription;
import com.macauskylink.amms.modules.market.mapper.BizModuleComponentMapper;
import com.macauskylink.amms.modules.market.mapper.BizModuleMapper;
import com.macauskylink.amms.modules.market.mapper.TenantModuleSubscriptionMapper;
import com.macauskylink.amms.modules.page.entity.SysMenu;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.page.mapper.SysMenuMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.sys.entity.SysCompany;
import com.macauskylink.amms.modules.sys.entity.SysRole;
import com.macauskylink.amms.modules.sys.entity.SysUser;
import com.macauskylink.amms.modules.sys.mapper.SysCompanyMapper;
import com.macauskylink.amms.modules.sys.mapper.SysRoleMapper;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.modules.sys.mapper.SysUserMapper;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.HashMap;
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

/** 平台管理（Platform Console）集成测试：控制面/租户面隔离、租户目录与初始化。 */
@SpringBootTest(properties = "spring.profiles.active=test")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlatformConsoleIntegrationTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private SysTenantMapper tenantMapper;
    @Autowired
    private SysUserMapper userMapper;
    @Autowired
    private SysRoleMapper roleMapper;
    @Autowired
    private SysMenuMapper menuMapper;
    @Autowired
    private SysPageMapper pageMapper;
    @Autowired
    private SysCompanyMapper companyMapper;
    @Autowired
    private BizModuleMapper bizModuleMapper;
    @Autowired
    private BizModuleComponentMapper componentMapper;
    @Autowired
    private TenantModuleSubscriptionMapper subscriptionMapper;

    @Test
    void platformAndTenantPlanesAreIsolated() throws Exception {
        String platformToken = token("platform", "platform123", "platform");
        String adminToken = token("admin", "123456", "macau-skylink");

        mockMvc.perform(get("/api/v1/platform/tenants").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/system/roles").header("Authorization", "Bearer " + platformToken))
                .andExpect(status().isForbidden());
        JsonNode platformMenus = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + platformToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(platformMenus.toString()).contains("platform", "Tenants", "Tenant Initialization");
        assertThat(platformMenus.toString()).doesNotContain("User Management", "Menu Management");

        JsonNode tenantMenus = data(mockMvc.perform(get("/api/v1/system/menus")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(tenantMenus.toString()).contains("User Management", "System");
        assertThat(tenantMenus.toString()).doesNotContain("Platform Console", "/platform/tenant");

        JsonNode me = data(mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + platformToken))
                .andExpect(status().isOk())
                .andReturn());
        assertThat(me.path("tenantId").asText()).isEqualTo("platform");
        assertThat(me.path("permissions").toString()).contains("platform:tenant:list");
        assertThat(me.path("permissions").toString()).doesNotContain("system:user:list");
    }

    @Test
    void createAndInitializeTenant() throws Exception {
        String platformToken = token("platform", "platform123", "platform");
        String code = "t-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Long tenantId = null;
        try {
            JsonNode created = data(mockMvc.perform(post("/api/v1/platform/tenants")
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("code", code, "name", "Test Tenant"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.code").value(code))
                    .andExpect(jsonPath("$.data.platform").value(false))
                    .andReturn());
            tenantId = created.path("id").asLong();

            JsonNode publicTenants = data(mockMvc.perform(get("/api/v1/auth/tenants"))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(publicTenants.toString()).contains(code, "Test Tenant");

            JsonNode status = data(mockMvc.perform(get("/api/v1/platform/provisioning/status")
                            .param("tenantId", String.valueOf(tenantId))
                            .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(status.path("initialized").asBoolean()).isFalse();

            JsonNode result = data(mockMvc.perform(post("/api/v1/platform/provisioning/initialize")
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "tenantId", tenantId,
                                    "adminUsername", "tenantadmin",
                                    "adminPassword", "Init123456",
                                    "adminNickname", "Tenant Admin"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.adminCreated").value(true))
                    .andReturn());
            assertThat(result.path("menusCreated").asInt()).isGreaterThan(20);
            assertThat(result.path("pagesCreated").asInt()).isGreaterThan(10);
            assertThat(result.path("rolesCreated").asInt()).isGreaterThan(0);

            JsonNode after = data(mockMvc.perform(get("/api/v1/platform/provisioning/status")
                            .param("tenantId", String.valueOf(tenantId))
                            .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(after.path("initialized").asBoolean()).isTrue();
            assertThat(after.path("adminUsername").asText()).isEqualTo("tenantadmin");

            String tenantToken = token("tenantadmin", "Init123456", code);
            JsonNode tenantMe = data(mockMvc.perform(get("/api/v1/auth/me")
                            .header("Authorization", "Bearer " + tenantToken))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(tenantMe.path("permissions").toString()).contains("system:user:list");
            assertThat(tenantMe.path("permissions").toString()).doesNotContain("platform:tenant:list");
            mockMvc.perform(get("/api/v1/platform/tenants").header("Authorization", "Bearer " + tenantToken))
                    .andExpect(status().isForbidden());
        } finally {
            if (tenantId != null) cleanup(tenantId);
        }
    }

    @Test
    void tenantLicenseModuleLicenseAndCompanyTreeAreManagedAndEnforced() throws Exception {
        String platformToken = token("platform", "platform123", "platform");
        String code = "lic-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        Long tenantId = null;
        try {
            JsonNode created = data(mockMvc.perform(post("/api/v1/platform/tenants")
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "code", code, "name", "License Test", "nameEn", "License Test EN",
                                    "licenseStart", LocalDate.now().toString(),
                                    "licenseEnd", LocalDate.now().plusYears(1).toString(), "status", 1))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.nameEn").value("License Test EN"))
                    .andExpect(jsonPath("$.data.isolation").value("shared_db_tenant_id"))
                    .andReturn());
            tenantId = created.path("id").asLong();

            mockMvc.perform(post("/api/v1/platform/provisioning/initialize")
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of(
                                    "tenantId", tenantId, "adminUsername", "tenantadmin",
                                    "adminPassword", "Init123456", "adminNickname", "Tenant Admin"))))
                    .andExpect(status().isOk());
            token("tenantadmin", "Init123456", code);

            JsonNode licenses = data(mockMvc.perform(get("/api/v1/platform/tenants/{id}/licenses", tenantId)
                            .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(licenses.isArray()).isTrue();
            assertThat(licenses.size()).isGreaterThan(0);
            long moduleId = licenses.get(0).path("moduleId").asLong();

            mockMvc.perform(put("/api/v1/platform/tenants/{id}/licenses/{moduleId}", tenantId, moduleId)
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("startsOn", LocalDate.now().toString(),
                                    "endsOn", LocalDate.now().plusDays(15).toString(), "active", true))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.licenseStatus").value("expiring"));

            mockMvc.perform(put("/api/v1/platform/tenants/{id}/licenses/{moduleId}", tenantId, moduleId)
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("startsOn", LocalDate.now().minusMonths(1).toString(),
                                    "endsOn", LocalDate.now().minusDays(1).toString(), "active", true))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.licenseStatus").value("expired"));

            JsonNode seededCompanies = data(mockMvc.perform(
                            get("/api/v1/platform/tenants/{id}/companies", tenantId)
                                    .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isOk())
                    .andReturn());
            assertThat(seededCompanies.size()).isEqualTo(1);
            long hqId = seededCompanies.get(0).path("id").asLong();
            mockMvc.perform(post("/api/v1/platform/tenants/{id}/companies", tenantId)
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("parentId", hqId, "code", "sub-" + code,
                                    "name", "分公司", "nameEn", "Branch", "companyType", "subsidiary"))))
                    .andExpect(status().isOk());
            mockMvc.perform(get("/api/v1/platform/tenants/{id}/companies", tenantId)
                            .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.length()").value(2));
            mockMvc.perform(delete("/api/v1/platform/companies/{id}", hqId)
                            .header("Authorization", "Bearer " + platformToken))
                    .andExpect(status().isConflict());

            mockMvc.perform(put("/api/v1/platform/tenants/{id}", tenantId)
                            .header("Authorization", "Bearer " + platformToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("name", "License Test", "nameEn", "License Test EN",
                                    "licenseStart", LocalDate.now().minusYears(1).toString(),
                                    "licenseEnd", LocalDate.now().minusDays(1).toString(), "status", 1))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.licenseStatus").value("expired"));
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json(Map.of("tenant", code, "username", "tenantadmin",
                                    "password", "Init123456"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value(AuthErrorCodes.TENANT_LICENSE_EXPIRED));
        } finally {
            if (tenantId != null) cleanup(tenantId);
        }
    }

    private void cleanup(Long tenantId) {
        subscriptionMapper.delete(Wrappers.<TenantModuleSubscription>lambdaQuery()
                .eq(TenantModuleSubscription::getTenantId, tenantId));
        componentMapper.delete(Wrappers.<BizModuleComponent>lambdaQuery()
                .eq(BizModuleComponent::getTenantId, tenantId));
        bizModuleMapper.delete(Wrappers.<BizModule>lambdaQuery()
                .eq(BizModule::getTenantId, tenantId));
        companyMapper.delete(Wrappers.<SysCompany>lambdaQuery()
                .eq(SysCompany::getTenantId, tenantId));
        roleMapper.deleteRoleMenusByTenant(tenantId);
        userMapper.deleteUserRolesByTenant(tenantId);
        userMapper.delete(Wrappers.<SysUser>lambdaQuery().eq(SysUser::getTenantId, tenantId));
        roleMapper.delete(Wrappers.<SysRole>lambdaQuery().eq(SysRole::getTenantId, tenantId));
        menuMapper.delete(Wrappers.<SysMenu>lambdaQuery().eq(SysMenu::getTenantId, tenantId));
        pageMapper.delete(Wrappers.<SysPage>lambdaQuery().eq(SysPage::getTenantId, tenantId));
        tenantMapper.deleteById(tenantId);
    }

    private String token(String username, String password, String tenant) throws Exception {
        Map<String, Object> payload = new HashMap<>();
        payload.put("tenant", tenant);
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
