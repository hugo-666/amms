package com.macauskylink.amms.modules.page.service;

import com.macauskylink.amms.modules.page.dto.request.PagePublishRequest;
import com.macauskylink.amms.modules.page.dto.request.PageSaveRequest;
import com.macauskylink.amms.modules.page.dto.response.PageResponse;
import com.macauskylink.amms.modules.page.dto.response.PageVersionResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface PageService {

    List<PageResponse> list(AuthPrincipal principal);

    PageResponse get(AuthPrincipal principal, Long id);

    /** Published layout consumed by /p/:pageCode at runtime. */
    PageResponse runtime(AuthPrincipal principal, String code);

    PageResponse saveDraft(AuthPrincipal principal, Long id, PageSaveRequest request);

    PageResponse publish(AuthPrincipal principal, Long id, PagePublishRequest request);

    PageResponse rollback(AuthPrincipal principal, Long id, Integer version);

    List<PageVersionResponse> versions(AuthPrincipal principal, Long id);
}
