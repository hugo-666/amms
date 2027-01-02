package com.macauskylink.amms.modules.auth.service;

import com.macauskylink.amms.modules.auth.dto.request.LoginRequest;
import com.macauskylink.amms.modules.auth.dto.response.CurrentUserResponse;
import com.macauskylink.amms.modules.auth.dto.response.PublicTenantResponse;
import com.macauskylink.amms.security.AuthPrincipal;
import java.util.List;

public interface AuthService {

    List<PublicTenantResponse> listPublicTenants();

    AuthTokens login(LoginRequest request);

    AuthTokens refresh(String refreshToken);

    void logout(String refreshToken);

    CurrentUserResponse currentUser(AuthPrincipal principal);
}
