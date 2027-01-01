package com.macauskylink.amms.modules.market.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record SubscriptionRequest(
        @NotNull Long moduleId,
        @NotEmpty List<@NotNull Long> componentIds) {
}
