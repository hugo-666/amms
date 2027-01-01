package com.macauskylink.amms.modules.page.dto.request;

import jakarta.validation.constraints.Size;

public record PagePublishRequest(@Size(max = 255) String changeNote) {
}
