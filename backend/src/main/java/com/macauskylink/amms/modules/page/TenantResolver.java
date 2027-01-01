package com.macauskylink.amms.modules.page;

import com.baomidou.mybatisplus.core.toolkit.Wrappers;
import com.macauskylink.amms.modules.auth.AuthErrorCodes;
import com.macauskylink.amms.modules.sys.entity.SysTenant;
import com.macauskylink.amms.modules.sys.mapper.SysTenantMapper;
import com.macauskylink.amms.security.AuthPrincipal;
import com.macauskylink.amms.common.exception.BusinessException;
import org.springframework.stereotype.Component;

/** Resolve the numeric tenant id carried by the stateless JWT principal. */
@Component
public class TenantResolver {

    private static final int STATUS_ENABLED = 1;

    private final SysTenantMapper tenantMapper;

    public TenantResolver(SysTenantMapper tenantMapper) {
        this.tenantMapper = tenantMapper;
    }

    public Long resolve(AuthPrincipal principal) {
        if (principal == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Unauthorized");
        }
        SysTenant tenant = tenantMapper.selectOne(Wrappers.<SysTenant>lambdaQuery()
                .eq(SysTenant::getCode, principal.tenantId())
                .eq(SysTenant::getStatus, STATUS_ENABLED));
        if (tenant == null) {
            throw BusinessException.unauthorized(AuthErrorCodes.SESSION_INVALID, "Tenant is unavailable");
        }
        return tenant.getId();
    }
}
