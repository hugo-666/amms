package com.macauskylink.amms.modules.page.controller;

import com.macauskylink.amms.common.api.ApiResponse;
import com.macauskylink.amms.modules.page.dto.response.PageResponse;
import com.macauskylink.amms.modules.page.service.PageService;
import com.macauskylink.amms.security.AuthPrincipal;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Runtime page layout consumed by /p/:pageCode; only published layouts are served. */
@RestController
@RequestMapping("/api/v1/pages")
public class RuntimePageController {

    private final PageService pageService;

    public RuntimePageController(PageService pageService) {
        this.pageService = pageService;
    }

    @GetMapping("/{code}")
    public ApiResponse<PageResponse> runtime(
            @AuthenticationPrincipal AuthPrincipal principal, @PathVariable String code) {
        PageResponse page = pageService.runtime(principal, code);
        String required = page.permission();
        if (required != null && !required.isBlank() && !hasPermission(required)) {
            throw new AccessDeniedException("Access denied to page: " + code);
        }
        return ApiResponse.ok(page);
    }

    private boolean hasPermission(String required) {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null) return false;
        for (GrantedAuthority authority : auth.getAuthorities()) {
            String granted = authority.getAuthority();
            if ("*".equals(granted) || required.equals(granted)) return true;
            if (granted.endsWith(":*") && required.startsWith(granted.substring(0, granted.length() - 1))) {
                return true;
            }
        }
        return false;
    }
}
