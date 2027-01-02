package com.macauskylink.amms.modules.page.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.market.MarketErrorCodes;
import com.macauskylink.amms.modules.market.entity.TenantModuleSubscription;
import com.macauskylink.amms.modules.market.mapper.TenantModuleSubscriptionMapper;
import com.macauskylink.amms.modules.page.PageErrorCodes;
import com.macauskylink.amms.modules.page.TenantResolver;
import com.macauskylink.amms.modules.page.dto.request.PagePublishRequest;
import com.macauskylink.amms.modules.page.dto.request.PageSaveRequest;
import com.macauskylink.amms.modules.page.dto.response.PageResponse;
import com.macauskylink.amms.modules.page.dto.response.PageVersionResponse;
import com.macauskylink.amms.modules.page.entity.SysPage;
import com.macauskylink.amms.modules.page.entity.SysPageVersion;
import com.macauskylink.amms.modules.page.mapper.SysPageMapper;
import com.macauskylink.amms.modules.page.mapper.SysPageVersionMapper;
import com.macauskylink.amms.modules.page.service.PageService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 页面元数据与发布管理：草稿与已发布布局分离，发布/回滚逐版留痕。
 * 内置静态页面（现有管理菜单）不可在此编辑；业务页面按 IT 运维配置的展示规则复用同一个插件组件。
 */
@Service
public class PageServiceImpl implements PageService {

    private static final int BUILTIN_FLAG = 1;

    private final SysPageMapper pageMapper;
    private final SysPageVersionMapper versionMapper;
    private final TenantResolver tenantResolver;
    private final TenantModuleSubscriptionMapper subscriptionMapper;
    private final ObjectMapper objectMapper;

    public PageServiceImpl(SysPageMapper pageMapper, SysPageVersionMapper versionMapper,
            TenantResolver tenantResolver, TenantModuleSubscriptionMapper subscriptionMapper,
            ObjectMapper objectMapper) {
        this.pageMapper = pageMapper;
        this.versionMapper = versionMapper;
        this.tenantResolver = tenantResolver;
        this.subscriptionMapper = subscriptionMapper;
        this.objectMapper = objectMapper;
    }

    @Override
    public List<PageResponse> list(AuthPrincipal principal) {
        return pageMapper.selectList(Wrappers.<SysPage>lambdaQuery()
                        .eq(SysPage::getTenantId, tenantResolver.resolve(principal))
                        .orderByAsc(SysPage::getId))
                .stream().map(this::toResponse).toList();
    }

    @Override
    public PageResponse get(AuthPrincipal principal, Long id) {
        return toResponse(loadPage(tenantResolver.resolve(principal), id));
    }

    @Override
    public PageResponse runtime(AuthPrincipal principal, String code) {
        SysPage page = pageMapper.selectOne(Wrappers.<SysPage>lambdaQuery()
                .eq(SysPage::getTenantId, tenantResolver.resolve(principal))
                .eq(SysPage::getCode, code));
        if (page == null || !"published".equals(page.getStatus()) || page.getPublishedLayoutJson() == null) {
            throw BusinessException.notFound(PageErrorCodes.PAGE_NOT_PUBLISHED, "Published page not found: " + code);
        }
        if (page.getModuleId() != null) {
            TenantModuleSubscription subscription = subscriptionMapper.selectOne(
                    Wrappers.<TenantModuleSubscription>lambdaQuery()
                            .eq(TenantModuleSubscription::getTenantId, page.getTenantId())
                            .eq(TenantModuleSubscription::getModuleId, page.getModuleId())
                            .eq(TenantModuleSubscription::getStatus, "active"));
            boolean licensed = subscription != null
                    && (subscription.getEndsOn() == null || !subscription.getEndsOn().isBefore(LocalDate.now()));
            if (!licensed) {
                throw BusinessException.conflict(MarketErrorCodes.MODULE_LICENSE_EXPIRED,
                        "Module license is inactive or expired");
            }
        }
        PageResponse response = toResponse(page);
        return new PageResponse(response.id(), response.code(), response.name(), response.renderMode(),
                response.publishedLayoutJson(), response.version(), response.status(),
                response.publishedLayoutJson(), response.publishedVersion(), response.permission(),
                response.menuId(), response.builtin(), response.source());
    }

    @Override
    @Transactional
    public PageResponse saveDraft(AuthPrincipal principal, Long id, PageSaveRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        SysPage page = loadPage(tenantId, id);
        requireEditable(page);
        parseLayout(request.layoutJson());
        page.setLayoutJson(request.layoutJson());
        page.setVersion(page.getVersion() == null ? 1 : page.getVersion() + 1);
        page.setRenderMode("schema");
        page.setUpdatedBy(principal.username());
        pageMapper.updateById(page);
        return toResponse(page);
    }

    @Override
    @Transactional
    public PageResponse publish(AuthPrincipal principal, Long id, PagePublishRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        SysPage page = loadPage(tenantId, id);
        requireEditable(page);
        if (page.getLayoutJson() == null || page.getLayoutJson().isBlank()) {
            throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "No draft layout to publish");
        }
        parseLayout(page.getLayoutJson());
        int version = page.getVersion() == null || page.getVersion() < 1 ? 1 : page.getVersion();
        page.setVersion(version);
        page.setStatus("published");
        page.setPublishedLayoutJson(page.getLayoutJson());
        page.setPublishedVersion(version);
        page.setUpdatedBy(principal.username());
        pageMapper.updateById(page);
        recordVersion(tenantId, page, version, page.getLayoutJson(), "published",
                principal.username(), request == null ? null : request.changeNote());
        return toResponse(page);
    }

    @Override
    @Transactional
    public PageResponse rollback(AuthPrincipal principal, Long id, Integer version) {
        Long tenantId = tenantResolver.resolve(principal);
        SysPage page = loadPage(tenantId, id);
        requireEditable(page);
        SysPageVersion target = versionMapper.selectOne(Wrappers.<SysPageVersion>lambdaQuery()
                .eq(SysPageVersion::getPageId, id)
                .eq(SysPageVersion::getTenantId, tenantId)
                .eq(SysPageVersion::getVersion, version));
        if (target == null) {
            throw BusinessException.notFound(PageErrorCodes.PAGE_NOT_FOUND, "Page version not found: " + version);
        }
        int nextVersion = (page.getVersion() == null ? 0 : page.getVersion()) + 1;
        page.setVersion(nextVersion);
        page.setLayoutJson(target.getLayoutJson());
        page.setPublishedLayoutJson(target.getLayoutJson());
        page.setPublishedVersion(nextVersion);
        page.setStatus("published");
        page.setUpdatedBy(principal.username());
        pageMapper.updateById(page);
        recordVersion(tenantId, page, nextVersion, target.getLayoutJson(), "rolled_back",
                principal.username(), "Rollback to version " + version);
        return toResponse(page);
    }

    @Override
    public List<PageVersionResponse> versions(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        loadPage(tenantId, id);
        return versionMapper.selectList(Wrappers.<SysPageVersion>lambdaQuery()
                        .eq(SysPageVersion::getPageId, id)
                        .eq(SysPageVersion::getTenantId, tenantId)
                        .orderByDesc(SysPageVersion::getVersion))
                .stream()
                .map(v -> new PageVersionResponse(v.getId(), v.getPageId(), v.getVersion(), v.getLayoutJson(),
                        v.getStatus(), v.getOperator(), v.getChangeNote(), v.getCreatedAt()))
                .toList();
    }

    private void recordVersion(Long tenantId, SysPage page, int version, String layoutJson,
            String status, String operator, String changeNote) {
        SysPageVersion record = new SysPageVersion();
        record.setTenantId(tenantId);
        record.setPageId(page.getId());
        record.setVersion(version);
        record.setLayoutJson(layoutJson);
        record.setStatus(status);
        record.setOperator(operator);
        record.setChangeNote(changeNote);
        versionMapper.insert(record);
    }

    private void parseLayout(String json) {
        try {
            JsonNode node = objectMapper.readTree(json);
            if (node == null || !node.isObject()) {
                throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Layout must be a JSON object");
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Invalid layout JSON");
        }
    }

    private SysPage loadPage(Long tenantId, Long id) {
        SysPage page = pageMapper.selectOne(Wrappers.<SysPage>lambdaQuery()
                .eq(SysPage::getTenantId, tenantId)
                .eq(SysPage::getId, id));
        if (page == null) {
            throw BusinessException.notFound(PageErrorCodes.PAGE_NOT_FOUND, "Page not found");
        }
        return page;
    }

    private void requireEditable(SysPage page) {
        if (page.getBuiltin() != null && page.getBuiltin() == BUILTIN_FLAG) {
            throw BusinessException.conflict(PageErrorCodes.PAGE_BUILTIN, "Built-in static page cannot be edited");
        }
    }

    private PageResponse toResponse(SysPage page) {
        return new PageResponse(page.getId(), page.getCode(), page.getName(), page.getRenderMode(),
                page.getLayoutJson(), page.getVersion(), page.getStatus(), page.getPublishedLayoutJson(),
                page.getPublishedVersion(), page.getPermission(), page.getMenuId(),
                page.getBuiltin() != null && page.getBuiltin() == BUILTIN_FLAG,
                page.getSource() == null ? "manual" : page.getSource());
    }
}
