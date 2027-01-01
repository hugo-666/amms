package com.macauskylink.amms.modules.page.service;

import com.macauskylink.amms.modules.page.dto.request.MenuCreateRequest;
import com.macauskylink.amms.modules.page.dto.request.MenuUpdateRequest;
import com.macauskylink.amms.modules.page.dto.response.MenuNodeResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface MenuService {

    /** Visible menu tree for the signed-in user, filtered by permission codes. */
    List<MenuNodeResponse> tree(AuthPrincipal principal);

    /** Full menu tree for IT operations management, including restricted nodes. */
    List<MenuNodeResponse> all(AuthPrincipal principal);

    MenuNodeResponse create(AuthPrincipal principal, MenuCreateRequest request);

    MenuNodeResponse update(AuthPrincipal principal, Long id, MenuUpdateRequest request);

    void delete(AuthPrincipal principal, Long id);
}
