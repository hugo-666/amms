package com.macauskylink.amms.modules.sys.dto.response;

import java.util.List;

public record UserPageResponse(
        List<UserResponse> records,
        long total,
        long page,
        long pageSize) {
}
