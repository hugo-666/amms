package com.macauskylink.amms.modules.market.service;

import com.macauskylink.amms.modules.market.dto.request.ComponentSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.ModuleSaveRequest;
import com.macauskylink.amms.modules.market.dto.request.SubscriptionRequest;
import com.macauskylink.amms.modules.market.dto.response.ComponentResponse;
import com.macauskylink.amms.modules.market.dto.response.ModuleResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

/** 业务模块目录、子部件构建台与租户订阅启用。 */
public interface MarketService {

    List<ModuleResponse> listModules(AuthPrincipal principal);

    ModuleResponse createModule(AuthPrincipal principal, ModuleSaveRequest request);

    ModuleResponse updateModule(AuthPrincipal principal, Long id, ModuleSaveRequest request);

    ModuleResponse publishModule(AuthPrincipal principal, Long id);

    void deleteModule(AuthPrincipal principal, Long id);

    ComponentResponse createComponent(AuthPrincipal principal, Long moduleId, ComponentSaveRequest request);

    ComponentResponse updateComponent(AuthPrincipal principal, Long id, ComponentSaveRequest request);

    void deleteComponent(AuthPrincipal principal, Long id);

    void subscribe(AuthPrincipal principal, SubscriptionRequest request);

    void unsubscribe(AuthPrincipal principal, Long moduleId);
}
