package com.macauskylink.amms.modules.page.service.impl;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.macauskylink.amms.common.exception.BusinessException;
import com.macauskylink.amms.modules.page.PageErrorCodes;
import com.macauskylink.amms.modules.page.TenantResolver;
import com.macauskylink.amms.modules.page.dto.request.PresetCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.PresetUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.PresetResponse;
import com.macauskylink.amms.modules.page.entity.WidgetPreset;
import com.macauskylink.amms.modules.page.mapper.WidgetPresetMapper;
import com.macauskylink.amms.modules.page.service.PresetService;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** 常用插件预设库：IT 运维维护；页面选用时复制规则（copy-on-use）。 */
@Service
public class PresetServiceImpl implements PresetService {

    private static final Set<String> PLUGIN_KEYS = Set.of("search", "table", "treeTable", "flow", "form", "tree");
    private static final int BUILTIN_FLAG = 1;

    private final WidgetPresetMapper presetMapper;
    private final TenantResolver tenantResolver;
    private final ObjectMapper objectMapper;

    public PresetServiceImpl(WidgetPresetMapper presetMapper, TenantResolver tenantResolver,
            ObjectMapper objectMapper) {
        this.presetMapper = presetMapper;
        this.tenantResolver = tenantResolver;
        this.objectMapper = objectMapper;
    }

    @Override
    public List<PresetResponse> list(AuthPrincipal principal, String pluginKey) {
        var query = Wrappers.<WidgetPreset>lambdaQuery()
                .eq(WidgetPreset::getTenantId, tenantResolver.resolve(principal))
                .orderByAsc(WidgetPreset::getSort)
                .orderByAsc(WidgetPreset::getId);
        if (pluginKey != null && !pluginKey.isBlank()) {
            query.eq(WidgetPreset::getPluginKey, pluginKey.trim());
        }
        return presetMapper.selectList(query).stream().map(this::toResponse).toList();
    }

    @Override
    @Transactional
    public PresetResponse create(AuthPrincipal principal, PresetCreateRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        String key = request.pluginKey().trim();
        String name = request.name().trim();
        if (!PLUGIN_KEYS.contains(key) || name.isEmpty()) {
            throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Invalid plugin key or preset name");
        }
        parseConfig(request.configJson());
        WidgetPreset existing = presetMapper.selectAnyByKeyAndName(tenantId, key, name);
        if (existing != null && (existing.getDeleted() == null || existing.getDeleted() == 0)) {
            throw BusinessException.conflict(PageErrorCodes.PRESET_NAME_EXISTS, "Preset name already exists");
        }
        Long id;
        if (existing != null) {
            presetMapper.restore(existing.getId(), request.configJson(),
                    request.sort() == null ? 0 : request.sort(), principal.username());
            id = existing.getId();
        } else {
            WidgetPreset preset = new WidgetPreset();
            preset.setTenantId(tenantId);
            preset.setPluginKey(key);
            preset.setName(name);
            preset.setConfigJson(request.configJson());
            preset.setSort(request.sort() == null ? 0 : request.sort());
            preset.setBuiltin(0);
            preset.setCreatedBy(principal.username());
            preset.setUpdatedBy(principal.username());
            presetMapper.insert(preset);
            id = preset.getId();
        }
        return toResponse(presetMapper.selectById(id));
    }

    @Override
    @Transactional
    public PresetResponse update(AuthPrincipal principal, Long id, PresetUpdateRequest request) {
        Long tenantId = tenantResolver.resolve(principal);
        WidgetPreset preset = loadPreset(tenantId, id);
        if (isBuiltin(preset)) {
            throw BusinessException.conflict(PageErrorCodes.PRESET_BUILTIN, "Built-in preset cannot be modified");
        }
        parseConfig(request.configJson());
        preset.setName(request.name().trim());
        preset.setConfigJson(request.configJson());
        preset.setSort(request.sort() == null ? preset.getSort() : request.sort());
        preset.setUpdatedBy(principal.username());
        presetMapper.updateById(preset);
        return toResponse(preset);
    }

    @Override
    @Transactional
    public void delete(AuthPrincipal principal, Long id) {
        Long tenantId = tenantResolver.resolve(principal);
        WidgetPreset preset = loadPreset(tenantId, id);
        if (isBuiltin(preset)) {
            throw BusinessException.conflict(PageErrorCodes.PRESET_BUILTIN, "Built-in preset cannot be deleted");
        }
        presetMapper.deleteById(id);
    }

    private WidgetPreset loadPreset(Long tenantId, Long id) {
        WidgetPreset preset = presetMapper.selectOne(Wrappers.<WidgetPreset>lambdaQuery()
                .eq(WidgetPreset::getTenantId, tenantId)
                .eq(WidgetPreset::getId, id));
        if (preset == null) {
            throw BusinessException.notFound(PageErrorCodes.PRESET_NOT_FOUND, "Preset not found");
        }
        return preset;
    }

    private void parseConfig(String json) {
        try {
            JsonNode node = objectMapper.readTree(json);
            if (node == null || !node.isObject()) {
                throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Preset config must be a JSON object");
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(PageErrorCodes.INVALID_LAYOUT, "Invalid preset config JSON");
        }
    }

    private boolean isBuiltin(WidgetPreset preset) {
        return preset.getBuiltin() != null && preset.getBuiltin() == BUILTIN_FLAG;
    }

    private PresetResponse toResponse(WidgetPreset preset) {
        return new PresetResponse(preset.getId(), preset.getPluginKey(), preset.getName(),
                preset.getConfigJson(), preset.getQueryId(), isBuiltin(preset), preset.getSort());
    }
}
