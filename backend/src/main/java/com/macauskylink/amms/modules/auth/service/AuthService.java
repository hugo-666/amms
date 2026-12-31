package com.macauskylink.amms.modules.auth.service;

import com.macauskylink.amms.modules.auth.dto.request.LoginRequest;
import com.macauskylink.amms.modules.auth.dto.response.CaptchaResponse;
import com.macauskylink.amms.modules.auth.dto.response.CurrentUserResponse;
import com.macauskylink.amms.security.AuthPrincipal;

public interface AuthService {

    CaptchaResponse issueCaptcha();

    AuthTokens login(LoginRequest request);

    AuthTokens refresh(String refreshToken);

    void logout(String refreshToken);

    CurrentUserResponse currentUser(AuthPrincipal principal);
}
