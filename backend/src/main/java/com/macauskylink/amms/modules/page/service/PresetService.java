package com.macauskylink.amms.modules.page.service;

import com.macauskylink.amms.modules.page.dto.request.PresetCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.PresetUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.PresetResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface PresetService {

    List<PresetResponse> list(AuthPrincipal principal, String pluginKey);

    PresetResponse create(AuthPrincipal principal, PresetCreateRequest request);

    PresetResponse update(AuthPrincipal principal, Long id, PresetUpdateRequest request);

    void delete(AuthPrincipal principal, Long id);
}
