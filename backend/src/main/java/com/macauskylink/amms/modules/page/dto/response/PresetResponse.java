package com.macauskylink.amms.modules.page.dto.response;

public record PresetResponse(
        Long id,
        String pluginKey,
        String name,
        String configJson,
        Long queryId,
        Boolean builtin,
        Integer sort) {
}
